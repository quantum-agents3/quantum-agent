// Client side of the XP programme: points, check-in and leaderboard calls.
export const POINTS = { task: 10, invite: 100, checkin: 20, wallet: 10 }
// Quantum Credit in US dollars, per task and per successful invite.
export const CREDIT = { task: 1, invite: 5, streak: 10, wallet: 1 }
export const STREAK_DAYS = 7
export const usd = n => `$${Number(n || 0).toLocaleString('en-US')}`

export async function fetchBoard(ref, limit = 25) {
  try {
    const res = await fetch(`/api/leaderboard?limit=${limit}${ref ? `&ref=${ref}` : ''}`, { cache: 'no-store' })
    const data = await res.json().catch(() => ({}))
    return res.ok && data.ok ? data : { ok: false, error: data.error || 'Could not load the leaderboard.' }
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' }
  }
}

export async function checkIn(pass) {
  try {
    const res = await fetch('/api/checkin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ref: pass.ref, key: pass.key }),
    })
    const data = await res.json().catch(() => ({}))
    return res.ok && data.ok ? data : { ok: false, status: res.status, error: data.error || 'Could not check in. Please try again.' }
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' }
  }
}

export const xpChanged = () => window.dispatchEvent(new Event('qa-xp'))

// Time until the next check-in opens (midnight UTC), as "5h 12m".
export function untilReset(now = Date.now()) {
  const next = new Date(now)
  next.setUTCHours(24, 0, 0, 0)
  const mins = Math.max(1, Math.ceil((next - now) / 60000))
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`
}
