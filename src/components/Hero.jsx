import { useRef } from 'react'
import useCircuit from './useCircuit.js'
import Counter from './Counter.jsx'
import Scramble from './Scramble.jsx'

const STATS = [
  { to: 64, label: 'parallel agents per task' },
  { to: 3, label: 'stages from fan-out to answer' },
  { to: 100, suffix: '%', label: 'of branches traced' },
  { to: 0, label: 'chains of thought you bet on alone' },
]

export default function Hero() {
  const canvas = useRef(null)
  useCircuit(canvas)
  return (
    <header className="band hero" id="top">
      <div className="wrap">
        <div className="pill" data-r><i className="pulse" /><Scramble text="Private beta · parallel reasoning" /></div>
        <h1 data-r style={{ '--d': '.1s' }}>Agents that explore <span className="grad">every path</span>, then commit to the best one.</h1>
        <p className="lead" data-r style={{ '--d': '.2s' }}>Quantum Agent runs a swarm of reasoning agents in parallel. Weak plans cancel out, strong ones reinforce, and you get one verified answer with the full trace.</p>
        <div className="cta" data-r style={{ '--d': '.3s' }}>
          <a className="btn glow" href="#demo">Try the live demo <span className="arr">→</span></a>
          <a className="btn" href="#how">See how it works</a>
        </div>
        <div className="stage3d" data-r style={{ '--d': '.4s' }}>
          <div className="circ glass" role="img" aria-label="Animated diagram: six agent wires pass through plan, tool and check gates, then converge on one measured answer">
            <div className="bar3"><i /><i /><i /><b style={{ fontWeight: 400, marginLeft: 8 }}>swarm.run()</b><span>● live</span></div>
            <canvas ref={canvas} />
            <p className="cap">6 agents in superposition → 1 measured answer</p>
          </div>
        </div>
        <div className="stats" data-r>
          {STATS.map(s => (
            <div key={s.label}><Counter to={s.to} suffix={s.suffix} /><p>{s.label}</p></div>
          ))}
        </div>
      </div>
    </header>
  )
}
