import { get, list } from '@vercel/blob'
import { adminPassword, authorized, slow } from './_auth.js'
import { emailOn } from './_email.js'
import { cleanup } from './_ratelimit.js'
import { creditOf, mutate, readState, setFake, today, xpOf } from './_xp.js'

// Admin data for /admin: every early access member with their scores, and actions
// to mark a member as fake or restore them. Same password as the CSV export.

const REF = /^[a-hjkmnp-z2-9]{8}$/
const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
})

async function gate(request) {
  if (!adminPassword()) return json(503, { ok: false, error: 'Admin is turned off. Set EXPORT_PASSWORD (12+ characters) in Vercel.' })
  if (!authorized(request)) { await slow(); return json(401, { ok: false, error: 'Wrong password.' }) }
  return null
}

// Members who joined before emails were kept in the XP state: fill them in once.
async function backfillEmails(state) {
  const missing = Object.entries(state.users).filter(([, u]) => !u.e)
  if (!missing.length) return
  const paths = []
  let cursor
  do {
    const page = await list({ prefix: 'signups/early-access/', cursor, limit: 1000 })
    for (const b of page.blobs) if (b.pathname.endsWith('.json')) paths.push(b.pathname)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  const byRef = {}
  for (let i = 0; i < paths.length; i += 10) {
    const batch = await Promise.all(paths.slice(i, i + 10).map(async p => {
      const res = await get(p, { access: 'private', useCache: false }).catch(() => null)
      if (!res || res.statusCode !== 200) return null
      try { return JSON.parse(await new Response(res.stream).text()) } catch { return null }
    }))
    for (const r of batch) if (r?.ref && r.email) byRef[r.ref] = r.email
  }
  const found = missing.filter(([ref]) => byRef[ref])
  if (!found.length) return
  await mutate(s => {
    for (const [ref] of found) if (s.users[ref] && !s.users[ref].e) s.users[ref].e = byRef[ref]
    return { result: null }
  })
  for (const [ref] of found) state.users[ref].e = byRef[ref]
}

export async function GET(request) {
  const denied = await gate(request)
  if (denied) return denied
  try {
    const state = await readState()
    await backfillEmails(state).catch(e => console.error('email backfill failed', e?.message))
    await cleanup().catch(e => console.error('rate limit cleanup failed', e?.message))
    const users = state.users
    const d = today()
    const pending = {}
    for (const u of Object.values(users)) if (u.by && !u.cr && !u.dup) pending[u.by] = (pending[u.by] || 0) + 1

    const members = Object.entries(users).map(([ref, u]) => ({
      ref,
      x: u.x,
      email: u.e || null,
      wallet: u.w || null,
      walletVerified: Boolean(u.wv),
      at: u.at,
      xp: xpOf(u),
      credit: creditOf(u),
      invites: u.inv,
      pending: pending[ref] || 0,
      checkins: u.ci,
      streak: u.streak,
      streakBonuses: u.sb || 0,
      lastCheckin: u.last,
      confirmed: Boolean(u.v),
      fake: Boolean(u.dup),
      flag: u.flag || (u.dup ? 'auto' : null),
      referredBy: u.by ? { ref: u.by, x: users[u.by]?.x || null, counted: Boolean(u.cr) } : null,
    }))
    members.sort((a, b) => Number(a.fake) - Number(b.fake) || b.xp - a.xp || String(a.at).localeCompare(String(b.at)))

    const live = members.filter(m => !m.fake)
    const summary = {
      members: live.length,
      fake: members.length - live.length,
      confirmed: live.filter(m => m.confirmed).length,
      walletsVerified: live.filter(m => m.walletVerified).length,
      invites: live.reduce((n, m) => n + m.invites, 0),
      pendingInvites: live.reduce((n, m) => n + m.pending, 0),
      credit: live.reduce((n, m) => n + m.credit, 0),
      xp: live.reduce((n, m) => n + m.xp, 0),
      checkinsToday: live.filter(m => m.lastCheckin === d).length,
      verifyOn: emailOn() && Boolean(process.env.XP_SECRET),
    }
    return json(200, { ok: true, summary, members })
  } catch (e) {
    console.error('admin read failed', e?.message)
    return json(502, { ok: false, error: 'Could not load members.' })
  }
}

export async function POST(request) {
  const denied = await gate(request)
  if (denied) return denied
  let data
  try { data = JSON.parse(await request.text()) } catch { return json(400, { ok: false, error: 'Invalid request.' }) }
  const ref = String(data.ref || '').toLowerCase()
  if (!REF.test(ref) || !['fake', 'restore'].includes(data.action)) return json(400, { ok: false, error: 'Invalid request.' })
  try {
    const requireVerify = emailOn() && Boolean(process.env.XP_SECRET)
    const r = await mutate(state => setFake(state, ref, data.action === 'fake', requireVerify))
    if (r.error) return json(404, { ok: false, error: 'Member not found.' })
    return json(200, { ok: true, changed: r.changed })
  } catch (e) {
    console.error('admin action failed', e?.message)
    return json(502, { ok: false, error: 'Could not save. Try again.' })
  }
}
