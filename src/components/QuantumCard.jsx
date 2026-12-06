import { useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { signup } from '../signup.js'
import './card.css'

const FINISHES = [
  ['void', 'Void'],
  ['aurora', 'Aurora'],
  ['prism', 'Prism'],
]

const PERKS = [
  ['01', 'A card for every agent', 'Issue a virtual card to each agent in one API call. Burn it when the task is done.'],
  ['02', 'Consensus to spend', 'Purchases above your threshold settle only after a quorum of agents signs off.'],
  ['03', 'Live spend rules', 'Daily caps, allowed merchants and a freeze switch, all changeable while agents run.'],
  ['04', 'Metal edition', 'A brushed-steel physical card for the humans on the team, tied to the same rules.'],
]

const WL_KEY = 'qa-card-wl'

export default function QuantumCard() {
  const [finish, setFinish] = useState('void')
  const [flip, setFlip] = useState(false)
  const [wl, setWl] = useState(() => {
    try { return { busy: false, err: false, msg: localStorage.getItem(WL_KEY) ? "You're already on the card waitlist." : '' } } catch { return { busy: false, err: false, msg: '' } }
  })
  const scene = useRef(null)

  const tilt = e => {
    if (e.pointerType === 'touch') return
    const el = scene.current, r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', `${(x - 0.5) * 22}deg`)
    el.style.setProperty('--rx', `${(0.5 - y) * 16}deg`)
    el.style.setProperty('--px', `${x * 100}%`)
    el.style.setProperty('--py', `${y * 100}%`)
  }
  const reset = () => {
    const s = scene.current.style
    s.setProperty('--rx', '0deg'); s.setProperty('--ry', '0deg'); s.setProperty('--px', '30%'); s.setProperty('--py', '20%')
  }

  const join = async e => {
    e.preventDefault()
    const form = e.currentTarget
    setWl({ busy: true, err: false, msg: '' })
    const r = await signup(form, 'card')
    if (r.ok) {
      form.reset()
      try { localStorage.setItem(WL_KEY, '1') } catch { /* private mode */ }
      setWl({ busy: false, err: false, msg: "You're on the card waitlist. We'll email you before launch." })
    } else setWl({ busy: false, err: true, msg: r.error })
  }

  return (
    <section className="band" id="card">
      <div className="wrap qc">
        <div className="qcstage" data-r>
          <div className="qcscene" ref={scene} onPointerMove={tilt} onPointerLeave={reset}>
            <button type="button" className={`qcard ${finish}${flip ? ' flip' : ''}`} onClick={() => setFlip(f => !f)}
              aria-label={flip ? 'Show card front' : 'Show card back'}>
              <span className="face front">
                <span className="holo" aria-hidden="true" />
                <span className="glare" aria-hidden="true" />
                <span className="qtop"><span className="qbrand"><Logo size={22} />QUANTUM</span><span className="qsoon">coming soon</span></span>
                <span className="qchip" aria-hidden="true"><i /><i /><i /><i /></span>
                <svg className="qnfc" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7a7 7 0 0 1 0 10M12 4.5a11 11 0 0 1 0 15M16 2a15 15 0 0 1 0 20" /></svg>
                <span className="qnum">|ψ⟩ 4207 •••• •••• 0042</span>
                <span className="qbot">
                  <span><small>Card holder</small>AGENT · SWARM-01</span>
                  <span><small>Valid</small>∞ / ∞</span>
                  <span className="qmark" aria-hidden="true"><i /><i /><i /></span>
                </span>
              </span>
              <span className="face back">
                <span className="glare" aria-hidden="true" />
                <span className="qstripe" aria-hidden="true" />
                <span className="qsig"><em>authorized agents only</em><b>•••</b></span>
                <span className="qrules">
                  <span><small>Daily cap</small>$500</span>
                  <span><small>Quorum</small>3 of 5</span>
                  <span><small>Merchants</small>cloud · api</span>
                </span>
                <span className="qfine">Concept design. Quantum Card is not issued yet and holds no funds.</span>
              </span>
            </button>
          </div>
          <div className="qcctl">
            <div className="chips" role="group" aria-label="Card finish">
              {FINISHES.map(([k, label]) => (
                <button key={k} type="button" className={`chip${finish === k ? ' on' : ''}`} aria-pressed={finish === k} onClick={() => setFinish(k)}>
                  <span className={`sw ${k}`} aria-hidden="true" />{label}
                </button>
              ))}
            </div>
            <button type="button" className="copy" onClick={() => setFlip(f => !f)}>{flip ? '↺ front' : '↻ flip card'}</button>
          </div>
          <pre className="qcode" aria-label="SDK preview"><span className="jk">card</span> = qa.cards.<span className="js">create</span>(agent=<span className="js">"researcher"</span>, cap=<span className="jn">500</span>)</pre>
        </div>

        <div className="qccopy">
          <span className="tag" data-r><span className="soonpill">Coming soon</span>// quantum card</span>
          <h2 data-r>A card your <span className="grad">agents</span> can spend with.</h2>
          <p className="soft qlead" data-r>
            Give each agent in the swarm its own card, with its own limits and audit trail. Nothing settles until the swarm agrees on it.
          </p>
          <ul className="qperks">
            {PERKS.map(([n, h, p], i) => (
              <li key={n} data-r style={{ '--d': `${i * 0.06}s` }}>
                <span className="qn">{n}</span>
                <div><h3>{h}</h3><p>{p}</p></div>
              </li>
            ))}
          </ul>
          <form className="qwl" onSubmit={join} data-r>
            <label htmlFor="cardmail" className="flabel">Email for the card waitlist</label>
            <input id="cardmail" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="name@company.com" />
            <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn glow" type="submit" disabled={wl.busy}>{wl.busy ? 'Sending…' : <>Join waitlist <span className="arr">→</span></>}</button>
          </form>
          <p className={`ok${wl.err ? ' bad' : ''}`} aria-live="polite">{wl.msg}</p>
          <p className="fnote">No spam. <a href="./privacy">Privacy policy</a></p>
        </div>
      </div>
    </section>
  )
}
