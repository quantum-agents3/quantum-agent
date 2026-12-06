import { createHash } from 'node:crypto'
import { put } from '@vercel/blob'

// Waitlist signups. Each email is stored once per list as a private JSON blob,
// named by a hash of the address so a repeat signup overwrites instead of duplicating.
const LISTS = new Set(['early-access', 'card'])
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,63}$/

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

  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(503, { ok: false, error: 'Signups are not open yet. Please try again later.' })

  const id = createHash('sha256').update(email).digest('hex').slice(0, 32)
  const record = {
    email,
    list,
    at: new Date().toISOString(),
    country: request.headers.get('x-vercel-ip-country') || null,
    page: String(data.page || '').slice(0, 200) || null,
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
  return json(200, { ok: true })
}

export function GET() {
  return json(405, { ok: false, error: 'Use POST.' })
}
