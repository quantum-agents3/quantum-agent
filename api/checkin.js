import { checkIn, CREDIT, keyOk, mutate, ranked, readState, stats, XP } from './_xp.js'

const REF = /^[a-hjkmnp-z2-9]{8}$/
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

// Daily check-in: once per UTC day, worth XP.checkin.
export async function POST(request) {
  const raw = await request.text()
  if (raw.length > 500) return json(413, { ok: false, error: 'Request too large.' })
  let data
  try { data = JSON.parse(raw) } catch { return json(400, { ok: false, error: 'Invalid request.' }) }
  const ref = String(data.ref || '').toLowerCase()
  if (!REF.test(ref)) return json(400, { ok: false, error: 'Invalid invite code.' })
  if (!process.env.XP_SECRET || !process.env.BLOB_READ_WRITE_TOKEN) return json(503, { ok: false, error: 'Check-in is not open yet.' })
  if (!keyOk(ref, data.key)) return json(403, { ok: false, error: 'Please fill in the early access tasks again on this device to check in.' })

  try {
    const r = await mutate(state => checkIn(state, ref))
    if (r.error) return json(404, { ok: false, error: 'We could not find your pass. Fill in the early access tasks again.' })
    const board = ranked(await readState())
    const rank = board.findIndex(e => e.ref === ref) + 1
    const pend = rank ? board[rank - 1].pend : 0
    return json(200, { ok: true, already: r.already, gained: r.already ? 0 : XP.checkin, bonus: r.bonus ? CREDIT.streak : 0, me: stats({ ...r.user, pend }, rank) })
  } catch (e) {
    console.error('checkin failed', e?.message)
    return json(502, { ok: false, error: 'Could not check in. Please try again.' })
  }
}

export function GET() {
  return json(405, { ok: false, error: 'Use POST.' })
}
