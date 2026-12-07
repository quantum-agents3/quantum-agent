import { createHash } from 'node:crypto'
import { del, get, list, put } from '@vercel/blob'

// Per-network signup limit, kept in Blob. The IP is never stored: only a salted hash,
// in a file per UTC day, so old days can simply be deleted.
export const LIMITS = [
  { window: 10 * 60 * 1000, max: 5 }, // 5 signups in 10 minutes
  { window: 24 * 60 * 60 * 1000, max: 20 }, // 20 signups in a day
]
const PREFIX = 'ratelimit/'

export function clientIp(request) {
  const h = request.headers
  return (h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || '').trim()
}

const day = ms => new Date(ms).toISOString().slice(0, 10)
const pathFor = (ip, ms) =>
  `${PREFIX}${day(ms)}/${createHash('sha256').update(`qa-rl:${process.env.XP_SECRET || ''}:${ip}`).digest('hex').slice(0, 32)}.json`

async function hitsAt(path) {
  const res = await get(path, { access: 'private', useCache: false })
  if (!res || res.statusCode !== 200) return []
  try {
    const v = JSON.parse(await new Response(res.stream).text())
    return Array.isArray(v.hits) ? v.hits : []
  } catch { return [] }
}

// Records one signup attempt. Returns { ok: true } or { ok: false, retryAfter } (seconds).
// Fails open: if Blob is unavailable the signup goes through.
export async function hit(request, now = Date.now()) {
  const ip = clientIp(request)
  if (!ip) return { ok: true }
  try {
    const path = pathFor(ip, now)
    // Today's file plus yesterday's, so the 24-hour window spans midnight UTC.
    const [cur, prev] = await Promise.all([hitsAt(path), hitsAt(pathFor(ip, now - 864e5))])
    const all = [...prev, ...cur]
    for (const { window, max } of LIMITS) {
      const recent = all.filter(t => t > now - window)
      if (recent.length >= max) return { ok: false, retryAfter: Math.ceil((Math.min(...recent) + window - now) / 1000) }
    }
    cur.push(now)
    await put(path, JSON.stringify({ hits: cur }), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true })
    return { ok: true }
  } catch (e) {
    console.error('rate limit check failed', e?.message)
    return { ok: true }
  }
}

// Deletes rate limit files older than yesterday. Called from the admin page.
export async function cleanup(now = Date.now()) {
  const keep = new Set([day(now), day(now - 864e5)])
  const old = []
  let cursor
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 })
    for (const b of page.blobs) if (!keep.has(b.pathname.slice(PREFIX.length, PREFIX.length + 10))) old.push(b.pathname)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  for (let i = 0; i < old.length; i += 100) await del(old.slice(i, i + 100))
  return old.length
}
