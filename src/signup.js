// Sends a waitlist signup to /api/signup and returns { ok, error, ref }.
// `extra` adds fields the early access list needs (wallet, X username, referral).
export async function signup(form, list, extra = {}) {
  const fd = new FormData(form)
  try {
    const res = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: fd.get('email'), website: fd.get('website'), list, page: location.pathname + location.hash, ...extra }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.ok) return { ok: true, ref: data.ref, x: data.x }
    return { ok: false, error: data.error || 'Something went wrong. Please try again.' }
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' }
  }
}
