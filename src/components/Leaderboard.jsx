import { useEffect, useState } from 'react'
import { loadPass } from '../referral.js'
import { CREDIT, POINTS, STREAK_DAYS, fetchBoard, usd } from '../xp.js'

const EARN = [
  ['Each early access task', POINTS.task, CREDIT.task, 'four tasks, once'],
  ['Each friend you invite', POINTS.invite, CREDIT.invite, 'when they finish the tasks'],
  ['Verify your wallet', POINTS.wallet, CREDIT.wallet, 'sign a free message, once'],
  ['Daily check-in', POINTS.checkin, 0, 'once a day, resets 00:00 UTC'],
  [`${STREAK_DAYS}-day check-in streak`, `${STREAK_DAYS}d`, CREDIT.streak, `every ${STREAK_DAYS} days in a row`],
]

export default function Leaderboard() {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [mine, setMine] = useState(() => loadPass()?.ref || null)

  useEffect(() => {
    let live = true
    const load = () => {
      const ref = loadPass()?.ref || null
      fetchBoard(ref, 20).then(d => {
        if (!live) return
        setMine(ref)
        if (d.ok) { setData(d); setErr('') } else setErr(d.error)
      })
    }
    load()
    window.addEventListener('qa-xp', load)
    return () => { live = false; window.removeEventListener('qa-xp', load) }
  }, [])

  const me = data?.me
  const meInTop = me && data.top.some(r => r.rank === me.rank)

  return (
    <section className="band" id="leaderboard">
      <div className="wrap">
        <div className="head lbhead" data-r>
          <div>
            <span className="tag">// leaderboard</span>
            <h2>Climb the <span className="grad">swarm.</span></h2>
          </div>
          <p className="soft">Earn XP and Quantum Credit by finishing the early access tasks, inviting friends and checking in every day. Keep a 7-day streak for a credit bonus. The leaderboard updates within a minute.</p>
        </div>

        <div className="lb" data-r>
          <aside className="lbearn glass">
            <span className="k">How to earn XP and credit</span>
            {EARN.map(([what, pts, credit, note]) => (
              <div key={what} className="lbrule">
                <b className="grad">{typeof pts === 'number' ? `+${pts}` : pts}</b>
                <div><span>{what}</span><small>{note}</small></div>
                <em className={credit ? '' : 'none'}>{credit ? `+${usd(credit)}` : 'XP only'}</em>
              </div>
            ))}
            {mine
              ? <a className="btn sm" href="#join">Check in today →</a>
              : <a className="btn glow sm" href="#join">Join and earn XP →</a>}
            <p className="lbfine">XP and Quantum Credit have no cash value and are not tokens. Credit can only be spent on Quantum Agent once paid plans launch. Fake or duplicate signups are removed. <a href="./terms#credit">Rules</a></p>
          </aside>

          <div className="lbtable glass" role="table" aria-label="Top XP earners">
            <div className="lbrow lbth" role="row">
              <span role="columnheader">Rank</span>
              <span role="columnheader">Member</span>
              <span role="columnheader" className="lbn lbinv">Invites</span>
              <span role="columnheader" className="lbn">Credit</span>
              <span role="columnheader" className="lbn">XP</span>
            </div>
            {!data && !err && Array.from({ length: 5 }, (_, i) => <div key={i} className="lbrow lbskel" aria-hidden="true"><i /><i /><i /><i /><i /></div>)}
            {err && <p className="lbempty">{err}</p>}
            {data && !data.top.length && <p className="lbempty">No one here yet. Finish the tasks to take the #1 spot.</p>}
            {data?.top.map(r => <Row key={r.rank} r={r} you={me?.rank === r.rank} />)}
            {me && !meInTop && (
              <>
                <div className="lbgap" aria-hidden="true">···</div>
                <Row r={{ rank: me.rank, x: me.x, xp: me.xp, credit: me.credit, invites: me.invites, wallet: me.walletVerified }} you />
              </>
            )}
            {data?.total > 0 && <p className="lbtotal">{data.total.toLocaleString()} member{data.total === 1 ? '' : 's'} on the board</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

function Row({ r, you }) {
  return (
    <div className={`lbrow${you ? ' you' : ''}${r.rank <= 3 ? ` top${r.rank}` : ''}`} role="row">
      <span role="cell" className="lbrank">{r.rank}</span>
      <span role="cell" className="lbname">
        <a href={`https://x.com/${r.x}`} target="_blank" rel="noopener noreferrer nofollow">@{r.x}</a>
        {r.wallet && <span className="lbv" title="Wallet verified" aria-label="Wallet verified">✓</span>}
        {you && <em>you</em>}
      </span>
      <span role="cell" className="lbn lbinv">{r.invites}</span>
      <span role="cell" className="lbn lbcr">{usd(r.credit)}</span>
      <span role="cell" className="lbn lbxp">{r.xp.toLocaleString()}</span>
    </div>
  )
}
