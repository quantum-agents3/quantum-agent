import { useEffect, useRef, useState } from 'react'
import Split from './Split.jsx'
import { swarmEstimate } from '../swarmMath.js'

const FIELDS = [
  ['agents', 'Agents in the swarm', 1, 64, 1, v => `${v}`],
  ['p', 'Chance one agent gets it right', 0.05, 0.6, 0.01, v => `${Math.round(v * 100)}%`],
  ['verify', 'Verification accuracy', 0.5, 0.99, 0.01, v => `${Math.round(v * 100)}%`],
  ['rounds', 'Rounds', 1, 8, 1, v => `${v}`],
  ['tokens', 'Tokens per agent run', 1000, 20000, 500, v => `${(v / 1000).toFixed(1)}k`],
  ['price', 'Model price per 1M tokens', 0.25, 15, 0.25, v => `$${v.toFixed(2)}`],
]
const PRESETS = [
  ['Quick check', { agents: 4, p: 0.35, verify: 0.85, rounds: 2, tokens: 3000, price: 1 }],
  ['Balanced', { agents: 16, p: 0.25, verify: 0.9, rounds: 4, tokens: 6000, price: 3 }],
  ['Hard problem', { agents: 48, p: 0.08, verify: 0.92, rounds: 6, tokens: 12000, price: 15 }],
]

export default function Calculator() {
  const [v, setV] = useState(PRESETS[1][1])
  const e = swarmEstimate(v)
  const fig = useRef(null)
  const svg = useRef(null)

  useEffect(() => {
    const s = svg.current, box = fig.current
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight
      const m = { l: 44, r: 18, t: 18, b: 34 }, iw = W - m.l - m.r, ih = H - m.t - m.b
      const X = n => m.l + ((n - 1) / 63) * iw, Y = p => m.t + (1 - p) * ih
      const pts = Array.from({ length: 64 }, (_, i) => [i + 1, swarmEstimate({ ...v, agents: i + 1 }).overall])
      const line = pts.map(([n, p], i) => `${i ? 'L' : 'M'}${X(n).toFixed(1)},${Y(p).toFixed(1)}`).join('')
      const area = `${line}L${X(64)},${Y(0)}L${X(1)},${Y(0)}Z`
      const ceil = Y(v.verify)
      const cx = X(e.n), cy = Y(e.overall)
      const ticksX = (W < 520 ? [1, 32, 64] : [1, 8, 16, 32, 48, 64]).map(n => `<text x="${X(n)}" y="${H - 12}" text-anchor="middle">${n}</text>`).join('')
      const ticksY = [0, 0.25, 0.5, 0.75, 1].map(p => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(p)}" y2="${Y(p)}" class="gl"/><text x="${m.l - 8}" y="${Y(p) + 4}" text-anchor="end">${p * 100}%</text>`).join('')
      const lx = Math.min(cx + 12, W - m.r - 150)
      s.innerHTML = `<defs><linearGradient id="ca" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4df3ff" stop-opacity=".35"/><stop offset="1" stop-color="#4df3ff" stop-opacity="0"/></linearGradient><linearGradient id="cl" x1="0" x2="1"><stop offset="0" stop-color="#4df3ff"/><stop offset=".6" stop-color="#8a6bff"/><stop offset="1" stop-color="#ff2e7e"/></linearGradient></defs>
        ${ticksY}${ticksX}
        <line x1="${m.l}" x2="${W - m.r}" y1="${ceil}" y2="${ceil}" class="ceil"/><text x="${W - m.r}" y="${ceil - 6}" text-anchor="end" class="ct">verification ceiling ${Math.round(v.verify * 100)}%</text>
        <path d="${area}" fill="url(#ca)"/><path d="${line}" fill="none" stroke="url(#cl)" stroke-width="3" class="glowline"/>
        <line x1="${cx}" x2="${cx}" y1="${cy}" y2="${Y(0)}" class="drop"/>
        <circle cx="${cx}" cy="${cy}" r="11" class="halo"/><circle cx="${cx}" cy="${cy}" r="5.5" fill="#ff2e7e"/>
        <text x="${lx}" y="${Math.max(m.t + 34, cy - 16)}" class="pt">${e.n} agents · ${(e.overall * 100).toFixed(1)}%</text>
        <text x="${W / 2}" y="${H}" text-anchor="middle" class="ax">agents</text>`
    }
    const ro = new ResizeObserver(draw)
    ro.observe(box)
    draw()
    return () => ro.disconnect()
  }, [v, e.n, e.overall])

  const lift = e.overall / Math.max(e.single, 1e-6)
  return (
    <section className="band pt0" id="calculator">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// swarm calculator</span><h2><Split text="How many agents does your problem need?" /></h2></div>
          <p>More branches raise the chance that one of them is right, until verification becomes the limit. Move the sliders to find the point where extra agents stop paying off.</p>
        </div>
        <div className="calc">
          <div className="glass card" data-r>
            <div className="chips">{PRESETS.map(([n, p]) => <button key={n} type="button" className={`chip${JSON.stringify(p) === JSON.stringify(v) ? ' on' : ''}`} onClick={() => setV(p)}>{n}</button>)}</div>
            {FIELDS.map(([k, label, min, max, step, fmt]) => (
              <div className="rng" key={k}>
                <label htmlFor={`c-${k}`}><span>{label}</span><b>{fmt(v[k])}</b></label>
                <input id={`c-${k}`} type="range" min={min} max={max} step={step} value={v[k]} style={{ '--f': `${((v[k] - min) / (max - min)) * 100}%` }} onChange={ev => setV({ ...v, [k]: +ev.target.value })} />
              </div>
            ))}
          </div>
          <div className="glass card calcout" data-r style={{ '--d': '.1s' }}>
            <div className="kpis">
              <div><span>Verified correct</span><b className="grad">{(e.overall * 100).toFixed(1)}%</b><small>vs {(e.single * 100).toFixed(1)}% for one agent</small></div>
              <div><span>Cost per task</span><b>${e.cost < 0.1 ? e.cost.toFixed(3) : e.cost.toFixed(2)}</b><small>{(e.totalTokens / 1000).toFixed(0)}k tokens · {e.agentRounds} agent-runs</small></div>
              <div><span>Lift</span><b>{lift.toFixed(1)}×</b><small>more likely to be right</small></div>
            </div>
            <div className="fig calcfig" ref={fig}><svg ref={svg} role="img" aria-label={`Chance of a verified correct answer by number of agents. At ${e.n} agents: ${(e.overall * 100).toFixed(1)} percent.`} /></div>
            <p className="note">Illustrative model: P = (1 − (1 − p)ⁿ) × verification. Rounds after the first run on about 40% of agents after pruning. Use your own numbers.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
