import { CREDIT, XP, mutate, readState } from './_xp.js'
import { chainOf } from './_chains.js'
import { walletMessage, walletSigned } from './_wallet.js'

// Wallet ownership check for early access members.
// GET  ?ref=code              -> { message, wallet, verified }  (the text to sign)
// POST { ref, signature }     -> { verified: true } when the signature comes from the member's wallet
const REF = /^[a-hjkmnp-z2-9]{8}$/
const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
})

export async function GET(request) {
  const ref = String(new URL(request.url).searchParams.get('ref') || '').toLowerCase()
  if (!REF.test(ref)) return json(400, { ok: false, error: 'Invalid invite code.' })
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(503, { ok: false, error: 'Not available yet.' })
  try {
    const u = (await readState()).users[ref]
    if (!u?.w) return json(404, { ok: false, error: 'Member not found.' })
    return json(200, { ok: true, wallet: u.w, chain: chainOf(u.w), verified: Boolean(u.wv), message: walletMessage(u.w, ref) })
  } catch (e) {
    console.error('wallet read failed', e?.message)
    return json(502, { ok: false, error: 'Could not load. Please try again.' })
  }
}

export async function POST(request) {
  const raw = await request.text()
  if (raw.length > 1000) return json(413, { ok: false, error: 'Request too large.' })
  let data
  try { data = JSON.parse(raw) } catch { return json(400, { ok: false, error: 'Invalid request.' }) }
  const ref = String(data.ref || '').toLowerCase()
  if (!REF.test(ref)) return json(400, { ok: false, error: 'Invalid invite code.' })
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(503, { ok: false, error: 'Not available yet.' })

  try {
    const r = await mutate(state => {
      const u = state.users[ref]
      if (!u?.w) return { result: { status: 404, error: 'Member not found.' }, write: false }
      const check = walletSigned(u.w, walletMessage(u.w, ref), data.signature)
      if (!check.ok && check.signer) {
        return { result: { status: 400, error: `This was signed by ${check.signer.slice(0, 6)}…${check.signer.slice(-4)}, not your wallet ${u.w.slice(0, 6)}…${u.w.slice(-4)}. Switch accounts in your wallet and try again.` }, write: false }
      }
      if (!check.ok) return { result: { status: 400, error: 'That signature is not valid for your wallet. Please try again.' }, write: false }
      if (u.wv) return { result: { already: true }, write: false }
      u.wv = true
      return { result: {} }
    })
    if (r.error) return json(r.status, { ok: false, error: r.error })
    return json(200, { ok: true, verified: true, already: Boolean(r.already), xp: r.already ? 0 : XP.wallet, credit: r.already ? 0 : CREDIT.wallet })
  } catch (e) {
    console.error('wallet verify failed', e?.message)
    return json(502, { ok: false, error: 'Could not save. Please try again.' })
  }
}
