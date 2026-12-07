import { CREDIT, ranked, readState, stats, XP } from './_xp.js'
import { emailOn } from './_email.js'

const REF = /^[a-hjkmnp-z2-9]{8}$/

// Public leaderboard: X username, XP and invites only. Add ?ref=code for that person's own stats.
export async function GET(request) {
  const url = new URL(request.url)
  const ref = (url.searchParams.get('ref') || '').toLowerCase()
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 25, 1), 100)
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ ok: false, error: 'Leaderboard is not open yet.' }, { status: 503 })
  try {
    const board = ranked(await readState())
    const top = board.slice(0, limit).map((e, i) => ({ rank: i + 1, x: e.x, xp: e.xp, credit: e.credit, invites: e.inv, wallet: e.wv }))
    const body = { ok: true, points: XP, credit: CREDIT, verifyOn: emailOn() && Boolean(process.env.XP_SECRET), total: board.length, top }
    if (REF.test(ref)) {
      const i = board.findIndex(e => e.ref === ref)
      if (i >= 0) {
        const e = board[i]
        body.me = stats({ x: e.x, t: 4, inv: e.inv, sb: e.sb, v: e.v, wv: e.wv, pend: e.pend, ci: e.ci, streak: e.streak, last: e.last }, i + 1)
      }
    }
    return Response.json(body, {
      headers: { 'cache-control': REF.test(ref) ? 'no-store' : 'public, max-age=0, s-maxage=30, stale-while-revalidate=120' },
    })
  } catch (e) {
    console.error('leaderboard failed', e?.message)
    return Response.json({ ok: false, error: 'Could not load the leaderboard.' }, { status: 502 })
  }
}
