import { verifyTokenOk } from './_email.js'
import { mutate, verifyUser } from './_xp.js'

const REF = /^[a-hjkmnp-z2-9]{8}$/

// The "Confirm my email" link from the welcome email. Confirms the address, credits
// the inviter if their invite was waiting on it, then sends the person back to the site.
export async function GET(request) {
  const url = new URL(request.url)
  const ref = (url.searchParams.get('r') || '').toLowerCase()
  const token = url.searchParams.get('t') || ''
  const back = status => new Response(null, {
    status: 303,
    headers: { location: `/?verified=${status}#join`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  })

  if (!REF.test(ref) || !verifyTokenOk(ref, token)) return back('invalid')
  try {
    const r = await mutate(state => verifyUser(state, ref))
    if (r.error) return back('invalid')
    return back(r.already ? 'already' : 'ok')
  } catch (e) {
    console.error('verify failed', e?.message)
    return back('error')
  }
}
