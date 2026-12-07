import { createHmac, timingSafeEqual } from 'node:crypto'
import { get, list, put, BlobPreconditionFailedError } from '@vercel/blob'

// XP for the early access programme. All scores live in one private JSON file,
// updated with ETag checks so two writes at once never overwrite each other.
// Files in /api that start with "_" are helpers, not endpoints.

export const XP = { task: 10, invite: 100, checkin: 20, wallet: 10 }
// Quantum Credit in US dollars: promotional usage credit, not cash.
export const CREDIT = { task: 1, invite: 5, streak: 10, wallet: 1 }
// A streak bonus is paid each time the check-in streak reaches a multiple of this.
export const STREAK_DAYS = 7
export const TASKS = 4
const PATH = 'xp/state.json'

export const xpOf = u => u.t * XP.task + u.inv * XP.invite + u.ci * XP.checkin + (u.wv ? XP.wallet : 0)
export const creditOf = u => u.t * CREDIT.task + u.inv * CREDIT.invite + (u.sb || 0) * CREDIT.streak + (u.wv ? CREDIT.wallet : 0)
export const today = () => new Date().toISOString().slice(0, 10)
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10)

// Secret per-person key that proves a check-in comes from the person who signed up.
export function keyFor(ref) {
  const secret = process.env.XP_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(`checkin:${ref}`).digest('hex').slice(0, 32)
}
export function keyOk(ref, key) {
  const want = keyFor(ref)
  if (!want || typeof key !== 'string' || key.length !== want.length) return false
  return timingSafeEqual(Buffer.from(key), Buffer.from(want))
}

async function readJson(pathname) {
  const res = await get(pathname, { access: 'private', useCache: false })
  if (!res || res.statusCode !== 200) return null
  return { data: JSON.parse(await new Response(res.stream).text()), etag: res.blob.etag }
}

function newUser({ x, wallet, at, email }) {
  return { x, w: wallet, e: email || null, t: TASKS, inv: 0, ci: 0, last: null, streak: 0, at }
}

// Adds a signup to the state. Invites count once per new person, and not when the
// new person reuses an X username or wallet that is already on the board.
// With requireVerify, the invite only counts once the new person confirms their email.
export function addSignup(state, { ref, x, wallet, at, email, referredBy, requireVerify = false }) {
  const u = state.users[ref]
  if (u) { if (u.w !== wallet) delete u.wv; u.x = x; u.w = wallet; if (email) u.e = email; return { added: false } }
  const lx = x.toLowerCase()
  const dup = Object.values(state.users).some(o => o.x.toLowerCase() === lx || (wallet && o.w === wallet))
  const nu = state.users[ref] = newUser({ x, wallet, at, email })
  if (dup) nu.dup = true
  if (referredBy && state.users[referredBy] && !dup) {
    nu.by = referredBy
    if (!requireVerify) { state.users[referredBy].inv++; nu.cr = true }
  }
  return { added: true }
}

// Confirms a member's email and, if their invite was waiting on it, credits the inviter.
export function verifyUser(state, ref) {
  const u = state.users[ref]
  if (!u) return { result: { error: 'not_found' }, write: false }
  if (u.v) return { result: { already: true }, write: false }
  u.v = true
  if (u.by && !u.cr && !u.dup && state.users[u.by]) { state.users[u.by].inv++; u.cr = true }
  return { result: { already: false } }
}

// Admin: mark a member as fake (hidden, and their invite taken back) or restore them.
export function setFake(state, ref, fake, requireVerify) {
  const u = state.users[ref]
  if (!u) return { result: { error: 'not_found' }, write: false }
  const inviter = u.by && state.users[u.by]
  if (fake) {
    if (u.dup && u.flag === 'admin') return { result: { changed: false }, write: false }
    u.dup = true
    u.flag = 'admin'
    if (u.cr && inviter) { inviter.inv = Math.max(0, inviter.inv - 1); u.cr = false }
  } else {
    if (!u.dup) return { result: { changed: false }, write: false }
    delete u.dup
    u.flag = 'restored'
    if (inviter && !u.cr && (!requireVerify || u.v)) { inviter.inv++; u.cr = true }
  }
  return { result: { changed: true } }
}

// Whether to send the welcome email now: not once confirmed, and at most every 10 minutes.
export function claimEmail(state, ref, now = Date.now()) {
  const u = state.users[ref]
  if (!u || u.v) return false
  if (u.es && now - u.es < 10 * 60 * 1000) return false
  u.es = now
  return true
}

// First run: build the state from the signups already stored.
async function rebuild() {
  const state = { v: 1, users: {} }
  const paths = []
  let cursor
  do {
    const page = await list({ prefix: 'signups/early-access/', cursor, limit: 1000 })
    for (const b of page.blobs) if (b.pathname.endsWith('.json')) paths.push(b.pathname)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  const recs = []
  for (let i = 0; i < paths.length; i += 10) {
    const batch = await Promise.all(paths.slice(i, i + 10).map(p => readJson(p).then(r => r?.data).catch(() => null)))
    for (const r of batch) if (r?.ref && r.x) recs.push(r)
  }
  recs.sort((a, b) => String(a.at).localeCompare(String(b.at)))
  for (const r of recs) addSignup(state, { ref: r.ref, x: r.x, wallet: r.wallet, at: r.at, email: r.email, referredBy: r.referred_by })
  return state
}

export async function readState() {
  const cur = await readJson(PATH)
  return cur ? cur.data : rebuild()
}

const conflict = e => e instanceof BlobPreconditionFailedError || /exist|precondition/i.test(e?.message || '')

// Runs fn on the latest state and saves it. fn returns { result, write }.
export async function mutate(fn) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const cur = await readJson(PATH)
    const state = cur ? cur.data : await rebuild()
    const { result, write = true } = fn(state)
    if (!write) return result
    try {
      await put(PATH, JSON.stringify(state), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: Boolean(cur),
        ...(cur ? { ifMatch: cur.etag } : {}),
      })
      return result
    } catch (e) {
      if (!conflict(e)) throw e
      await new Promise(r => setTimeout(r, 40 + Math.random() * 160 * (attempt + 1)))
    }
  }
  throw new Error('XP store is busy')
}

export function checkIn(state, ref) {
  const u = state.users[ref]
  if (!u) return { result: { error: 'not_found' }, write: false }
  const d = today()
  if (u.last === d) return { result: { already: true, user: u }, write: false }
  u.streak = u.last === yesterday() ? u.streak + 1 : 1
  u.last = d
  u.ci++
  const bonus = u.streak % STREAK_DAYS === 0
  if (bonus) u.sb = (u.sb || 0) + 1
  return { result: { already: false, bonus, user: u } }
}

// Public view: ranked by XP, earlier signups first on a tie. Duplicates are hidden.
export function ranked(state) {
  const pending = {}
  for (const u of Object.values(state.users)) if (u.by && !u.cr && !u.dup) pending[u.by] = (pending[u.by] || 0) + 1
  return Object.entries(state.users)
    .filter(([, u]) => !u.dup)
    .map(([ref, u]) => ({ ref, x: u.x, xp: xpOf(u), credit: creditOf(u), inv: u.inv, ci: u.ci, sb: u.sb || 0, streak: u.streak, last: u.last, at: u.at, v: Boolean(u.v), wv: Boolean(u.wv), pend: pending[ref] || 0 }))
    .sort((a, b) => b.xp - a.xp || String(a.at).localeCompare(String(b.at)))
}

export function stats(u, rank) {
  return {
    x: u.x, xp: xpOf(u), credit: creditOf(u), tasks: u.t, invites: u.inv, checkins: u.ci, streakBonuses: u.sb || 0,
    verified: Boolean(u.v), walletVerified: Boolean(u.wv), pendingInvites: u.pend || 0,
    // A streak only counts while the last check-in was today or yesterday.
    streak: u.last === today() || u.last === yesterday() ? u.streak : 0,
    checkedInToday: u.last === today(), rank: rank || null,
  }
}
