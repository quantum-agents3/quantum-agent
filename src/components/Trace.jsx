import { useState } from 'react'

const W = 720, LH = 42, TOP = 34, LEFT = 44, RIGHT = 26
const pct = w => `${(w * 100).toFixed(1)}%`

// Interactive timeline of a swarm run: one lane per agent, one column per round.
export default function Trace({ hist, events, plan, rounds, done }) {
  const [sel, setSel] = useState(null)
  const n = plan.a.length, H = TOP + n * LH + 6
  const X = r => LEFT + (r / rounds) * (W - LEFT - RIGHT)
  const Y = i => TOP + i * LH + LH / 2
  const last = hist.length - 1
  const lead = hist[last].indexOf(Math.max(...hist[last]))
  const pick = sel && sel.r <= last ? sel : { r: last, i: lead }
  const rad = w => 3 + Math.min(1, w * 1.6) * 12

  if (!events.length) {
    return (
      <div className="trace glass" id="trace">
        <Head done={false} />
        <p className="trempty">Run the agents above and every round is recorded here: who checked whom, what changed, and why one agent was measured.</p>
      </div>
    )
  }

  const w = hist[pick.r][pick.i], prev = pick.r ? hist[pick.r - 1][pick.i] : w, delta = w - prev
  const mine = events.filter(e => e.r === pick.r && (e.from === pick.i || e.to === pick.i))
  const copy = () => navigator.clipboard?.writeText(JSON.stringify({ task: plan.t, agents: plan.a, weights: hist, events }, null, 2)).catch(() => {})

  return (
    <div className="trace glass" id="trace">
      <Head done={done} />
      <div className="trsvg">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Swarm trace. Each lane is an agent, each column a round. Select a node for details.">
          <defs>
            <marker id="tr-c" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" className="ah c" /></marker>
            <marker id="tr-r" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" className="ah r" /></marker>
          </defs>
          {Array.from({ length: rounds + 1 }, (_, r) => (
            <g key={r}>
              <line x1={X(r)} x2={X(r)} y1={TOP - 6} y2={H - 4} className="col" />
              <text x={X(r)} y={18} textAnchor="middle" className={r === last ? 'now' : ''}>{r === 0 ? 'spawn' : r === rounds && done ? 'measure' : `r${r}`}</text>
            </g>
          ))}
          {plan.a.map((_, i) => (
            <g key={i}>
              <text x={8} y={Y(i) + 4}>a{i + 1}</text>
              <polyline className={`rib${done && i === lead ? ' win' : ''}`} points={hist.map((h, r) => `${X(r)},${Y(i)}`).join(' ')}
                style={{ strokeWidth: 2 + hist[last][i] * 18 }} />
            </g>
          ))}
          {events.filter(e => e.kind === 'confirm' || e.kind === 'refute').map((e, k) => {
            const x1 = X(e.r - 1) + rad(hist[e.r - 1][e.from]), y1 = Y(e.from), x2 = X(e.r) - rad(hist[e.r][e.to]) - 2, y2 = Y(e.to), xm = (x1 + x2) / 2
            return <path key={k} className={`e ${e.kind}`} d={`M${x1},${y1}C${xm},${y1} ${xm},${y2} ${x2},${y2}`} markerEnd={`url(#tr-${e.kind[0]})`} />
          })}
          {hist.map((h, r) => h.map((wv, i) => {
            const on = pick.r === r && pick.i === i
            const tool = events.some(e => e.r === r && e.kind === 'tool' && e.from === i)
            const open = () => setSel({ r, i })
            return (
              <g key={`${r}-${i}`} className={`nd${done && i === lead && r === last ? ' win' : ''}${on ? ' sel' : ''}`} tabIndex={0} role="button"
                aria-label={`Agent ${i + 1}, ${r ? `round ${r}` : 'spawn'}, weight ${pct(wv)}`} aria-pressed={on}
                onClick={open} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open() } }}>
                <circle className="hit" cx={X(r)} cy={Y(i)} r={16} />
                {tool && <circle className="tool" cx={X(r)} cy={Y(i)} r={rad(wv) + 4} />}
                <circle className="c" cx={X(r)} cy={Y(i)} r={rad(wv)} style={{ opacity: 0.35 + Math.min(0.65, wv * 2) }} />
                <circle className="ring" cx={X(r)} cy={Y(i)} r={rad(wv) + 6} />
              </g>
            )
          }))}
        </svg>
      </div>
      <aside className="trdet" aria-live="polite">
        <span className="k">{pick.r === 0 ? 'spawn' : `round ${pick.r}`}{done && pick.i === lead ? ' · measured' : ''}</span>
        <h4>Agent {pick.i + 1} · {plan.a[pick.i]}</h4>
        <div className="meta">
          <span>weight {pct(w)}</span>
          {pick.r > 0 && <span className={delta >= 0 ? 'up' : 'dn'}>{delta >= 0 ? '▲' : '▼'} {(Math.abs(delta) * 100).toFixed(1)} pts</span>}
        </div>
        <ul>
          {pick.r === 0
            ? <li>Spawned in superposition with an equal weight of 1/{n}.</li>
            : mine.length ? mine.map((e, k) => <li key={k} className={e.kind}>{e.text}</li>)
              : <li>No direct checks this round. The weight moved because the other agents' weights changed.</li>}
        </ul>
        <button type="button" className="copy" onClick={copy}>copy trace JSON</button>
      </aside>
    </div>
  )
}

function Head({ done }) {
  return (
    <div className="trhead">
      <div><span className="tag">// swarm trace</span><h3>{done ? 'Why this answer won' : 'Every branch, recorded'}</h3></div>
      <div className="legend" aria-hidden="true">
        <span><i />confirms</span><span><i className="rf" />refutes</span><span><i className="tl" />tool call</span><span><i className="wt" />weight</span>
      </div>
    </div>
  )
}
