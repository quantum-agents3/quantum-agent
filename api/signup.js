import { createHash } from 'node:crypto'
import { put } from '@vercel/blob'
import { addSignup, claimEmail, CREDIT, keyFor, mutate, XP } from './_xp.js'
import { emailOn, sendWelcome, verifyToken } from './_email.js'
import { isDisposable } from './_disposable.js'
import { hit } from './_ratelimit.js'

// Waitlist signups. Each email is stored once per list as a private JSON blob,
// named by a hash of the address so a repeat signup overwrites instead of duplicating.
const LISTS = new Set(['early-access', 'card'])
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,63}$/
const WALLET = /^0x[0-9a-fA-F]{40}$/
const X_USER = /^[A-Za-z0-9_]{1,15}$/
const REF = /^[a-hjkmnp-z2-9]{8}$/
const REF_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'

// A short, stable referral code for an email (same email always gets the same code).
function refCode(email) {
  const bytes = createHash('sha256').update(`qa-ref:${email}`).digest()
  let code = ''
  for (let i = 0; i < 8; i++) code += REF_CHARS[bytes[i] % REF_CHARS.length]
  return code
}

// Accepts "name", "@name" or a profile link such as https://x.com/name.
function cleanX(value) {
  let v = String(value || '').trim()
  v = v.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]
  return v
}

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

export async function POST(request) {
  const raw = await request.text()
  if (raw.length > 2000) return json(413, { ok: false, error: 'Request too large.' })

  let data
  try { data = JSON.parse(raw) } catch { return json(400, { ok: false, error: 'Invalid request.' }) }

  // Honeypot: real visitors never see or fill this field.
  if (data.website) return json(200, { ok: true })

  const email = String(data.email || '').trim().toLowerCase()
  const list = String(data.list || '')
  if (!LISTS.has(list)) return json(400, { ok: false, error: 'Unknown list.' })
  if (email.length > 254 || !EMAIL.test(email)) return json(400, { ok: false, error: 'Please enter a valid email address.' })
  if (isDisposable(email)) return json(400, { ok: false, error: 'Please use a permanent email address, not a temporary one.' })

  // Early access also asks for a wallet, an X username and a follow on X.
  let extra = {}
  if (list === 'early-access') {
    const wallet = String(data.wallet || '').trim()
    const x = cleanX(data.x)
    if (!WALLET.test(wallet)) return json(400, { ok: false, error: 'Please enter a valid EVM wallet address (0x followed by 40 characters).' })
    if (!X_USER.test(x)) return json(400, { ok: false, error: 'Please enter a valid X username.' })
    if (data.followed !== true) return json(400, { ok: false, error: 'Please follow us on X first (task 3).' })
    const ref = refCode(email)
    const by = String(data.ref || '').toLowerCase()
    extra = {
      wallet: wallet.toLowerCase(),
      x,
      followed_x: true,
      ref,
      referred_by: REF.test(by) && by !== ref ? by : null,
    }
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(503, { ok: false, error: 'Signups are not open yet. Please try again later.' })

  const limit = await hit(request)
  if (!limit.ok) {
    const r = json(429, { ok: false, error: 'Too many signups from your network. Please try again a little later.' })
    r.headers.set('retry-after', String(limit.retryAfter))
    return r
  }

  const id = createHash('sha256').update(email).digest('hex').slice(0, 32)
  const record = {
    email,
    list,
    at: new Date().toISOString(),
    country: request.headers.get('x-vercel-ip-country') || null,
    page: String(data.page || '').slice(0, 200) || null,
    ...extra,
  }

  try {
    await put(`signups/${list}/${id}.json`, JSON.stringify(record), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    })
  } catch (err) {
    console.error('signup store failed', err?.message)
    return json(502, { ok: false, error: 'Could not save your signup. Please try again.' })
  }
  if (!extra.ref) return json(200, { ok: true })

  // Score the signup: XP for the tasks, and an invite for whoever referred them.
  // When welcome emails are on, the invite waits until this person confirms their email.
  const verifyOn = emailOn() && Boolean(process.env.XP_SECRET)
  let send = false
  try {
    send = await mutate(state => {
      addSignup(state, { ref: extra.ref, x: extra.x, wallet: extra.wallet, at: record.at, email, referredBy: extra.referred_by, requireVerify: verifyOn })
      return { result: verifyOn && claimEmail(state, extra.ref) }
    })
  } catch (err) {
    console.error('xp update failed', err?.message)
  }

  let emailed = false
  if (send) {
    const site = (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '')
    const confirmUrl = `${site}/api/verify?r=${extra.ref}&t=${verifyToken(extra.ref)}`
    emailed = (await sendWelcome(email, { x: extra.x, ref: extra.ref, site, confirmUrl, credit: CREDIT })).sent
  }
  return json(200, { ok: true, ref: extra.ref, x: extra.x, key: keyFor(extra.ref), xp: XP.task * 4, credit: CREDIT.task * 4, emailed, verifyOn })
}

export function GET() {
  return json(405, { ok: false, error: 'Use POST.' })
}
