import { useEffect, useRef, useState } from 'react'
import { CUSTOM, PHASES, PRESETS } from '../data.js'
import Scramble from './Scramble.jsx'
import Split from './Split.jsx'
import Trace from './Trace.jsx'

const ROUNDS = 6
const even = () => Array(6).fill(1 / 6)
const pct = v => `${(v * 100).toFixed(0)}%`
const argmax = w => w.indexOf(Math.max(...w))

export default function Demo() {
  const [task, setTask] = useState(PRESETS[0].t)
  const [plan, setPlan] = useState(PRESETS[0])
  const [weights, setWeights] = useState(even)
  const [round, setRound] = useState(0)
  const [log, setLog] = useState([])
  const [hist, setHist] = useState([even()])
  const [events, setEvents] = useState([])
  const [runId, setRunId] = useState(0)
  const runRef = useRef(null)
  const timer = useRef(null)
  const logRef = useRef(null)

  const stop = () => { clearInterval(timer.current); timer.current = null }
  useEffect(() => stop, [])
  useEffect(() => { const f = () => runRef.current?.(); addEventListener('qa:run-demo', f); return () => removeEventListener('qa:run-demo', f) }, [])
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight }, [log])

  function reset(next = plan) { stop(); setPlan(next); setWeights(even()); setRound(0); setLog([]); setHist([even()]); setEvents([]) }
  function pick(p) { setTask(p.t); reset(p) }

  function run() {
    stop()
    const typed = task.trim()
    const p = PRESETS.find(x => x.t === typed) || { t: typed || 'Your task', ...CUSTOM }
    setPlan(p)
    let seed = typed.length * 7919 + 13
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let w = even(), r = 0
    setWeights(w); setRound(0); setHist([w]); setEvents([]); setRunId(x => x + 1)
    setLog([{ c: 'c', t: `> swarm.run("${p.t.slice(0, 48)}${p.t.length > 48 ? '…' : ''}")` }, { t: '  spawning 6 agents in superposition…' }])
    const step = () => {
      r++
      const prev = w
      w = w.map((v, i) => v * (i === p.w ? 1.55 + rnd() * 0.2 : 0.7 + rnd() * 0.6))
      const sum = w.reduce((a, b) => a + b, 0)
      w = w.map(v => v / sum)
      const lead = argmax(w)
      // Two cross-checks per round; whether one "confirms" or "refutes" follows the target's actual weight change.
      const check = (from, to) => {
        const up = w[to] > prev[to]
        return {
          r, from, to, kind: up ? 'confirm' : 'refute',
          text: up
            ? `Agent ${from + 1} reproduced agent ${to + 1}'s result on “${p.a[to]}”. Weight ${pct(prev[to])} → ${pct(w[to])}.`
            : `Agent ${from + 1} found a gap in agent ${to + 1}'s approach (“${p.a[to]}”). Weight ${pct(prev[to])} → ${pct(w[to])}.`,
        }
      }
      const a = Math.floor(rnd() * 6)
      let t = Math.floor(rnd() * 5); if (t >= a) t++
      let b = Math.floor(rnd() * 6); if (b === lead) b = (b + 1) % 6
      const c = Math.floor(rnd() * 6)
      const evs = [check(a, t), check(b, lead), { r, from: c, to: c, kind: 'tool', text: `Agent ${c + 1} ran a tool call to test “${p.a[c]}”.` }]
      if (r === ROUNDS) evs.push({ r, from: lead, to: lead, kind: 'measure', text: `Confidence ${pct(w[lead])} passed the threshold, so the swarm collapsed to agent ${lead + 1}.` })
      const lines = evs.filter(e => e.kind !== 'measure').map(e => ({
        t: (e.kind === 'tool' ? `[r${r}] agent ${e.from + 1} calls a tool` : `[r${r}] agent ${e.from + 1} ${e.kind}s agent ${e.to + 1}`).padEnd(36) + `w=${w[e.to].toFixed(2)}`,
      }))
      if (r === ROUNDS) lines.push({ c: 'p', t: `✓ measured agent ${lead + 1} · confidence ${w[lead].toFixed(2)}` })
      setWeights(w); setRound(r); setLog(l => [...l, ...lines]); setHist(h => [...h, w]); setEvents(x => [...x, ...evs])
      if (r >= ROUNDS) stop()
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let k = 0; k < ROUNDS; k++) step()
    } else {
      timer.current = setInterval(step, 750)
    }
  }

  useEffect(() => { runRef.current = run })
  const done = round >= ROUNDS
  const winner = done ? argmax(weights) : -1
  const spark = i => hist.map((w, k) => `${(k / ROUNDS) * 60},${(20 - w[i] * 20).toFixed(1)}`).join(' ')
  const running = round > 0 && !done

  return (
    <section className="band pt0" id="demo">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// live demo</span><h2><Split text="Watch a task collapse into an answer" /></h2></div>
          <p>Pick a task or write your own. Six agents propose strategies, their weights shift as they verify each other, and one is measured.</p>
        </div>
        <div className="demo">
          <div className="card glass" data-r>
            <label htmlFor="task">Task for the swarm</label>
            <input id="task" type="text" value={task} onChange={e => setTask(e.target.value)} onKeyDown={e => e.key === 'Enter' && run()} />
            <div className="chips">
              {PRESETS.map(p => (
                <button key={p.t} className={`chip${plan.t === p.t ? ' on' : ''}`} type="button" onClick={() => pick(p)}>
                  {p.t.split(' ').slice(0, 4).join(' ')}…
                </button>
              ))}
            </div>
            <div className="cta" style={{ justifyContent: 'flex-start' }}>
              <button className="btn glow" type="button" onClick={run}>{running ? 'Running…' : 'Run agents'} <span className="arr">→</span></button>
              <button className="btn" type="button" onClick={() => reset()}>Reset</button>
            </div>
            <div className="log" ref={logRef} aria-label="Agent log">
              {log.length ? log.map((l, i) => <div key={i} className={l.c || ''}>{l.t}</div>) : <div>$ waiting for a task_</div>}
            </div>
            <p className="note">Simulated in your browser to show the flow. No data leaves the page.</p>
          </div>
          <div className="card glass" data-r style={{ '--d': '.12s' }} aria-live="polite">
            <div className="stat">
              <Scramble className={`phase${running ? ' live' : ''}`} text={round ? PHASES[round - 1] : 'Ready'} />
              <span className="soft" style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>round {round}/{ROUNDS}</span>
            </div>
            <div>
              {plan.a.map((name, i) => (
                <div key={name} className={`row${i === winner ? ' win' : ''}`}>
                  <span className="nm">Agent {i + 1} · {name}</span>
                  <span className="pc"><svg className="spark" viewBox="-2 -2 64 24" aria-hidden="true"><polyline points={spark(i)} /></svg>{(weights[i] * 100).toFixed(1)}%</span>
                  <div className="bar"><i style={{ width: `${(weights[i] * 100).toFixed(1)}%` }} /></div>
                </div>
              ))}
            </div>
            <div className={`out${done ? '' : ' idle'}`}>
              {done
                ? <><strong>Answer · {Math.round(weights[winner] * 100)}% confidence.</strong> {plan.ans}</>
                : running ? 'Agents are exploring…' : 'Press Run to see the agents work.'}
            </div>
          </div>
        </div>
        <Trace key={runId} hist={hist} events={events} plan={plan} rounds={ROUNDS} done={done} />
      </div>
    </section>
  )
}
