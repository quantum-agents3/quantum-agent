import { useState } from 'react'
import { signup } from '../signup.js'

export default function Join() {
  const [state, setState] = useState({ busy: false, msg: '', err: false })
  const submit = async e => {
    e.preventDefault()
    const form = e.currentTarget
    setState({ busy: true, msg: '', err: false })
    const r = await signup(form, 'early-access')
    if (r.ok) { form.reset(); setState({ busy: false, msg: "You're on the list. We'll email you when your spot opens.", err: false }) }
    else setState({ busy: false, msg: r.error, err: true })
  }
  return (
    <section className="band pt0" id="join">
      <div className="wrap">
        <div className="final glass" data-r>
          <div className="glowball" aria-hidden="true" />
          <span className="tag">// early access</span>
          <h2>Stop betting on a <span className="grad">single</span> chain of thought.</h2>
          <p className="soft mt16">Join the early access list and we'll set up your first swarm with you.</p>
          <form onSubmit={submit}>
            <label htmlFor="email" className="flabel">Work email</label>
            <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="name@company.com" />
            <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn glow" type="submit" disabled={state.busy}>{state.busy ? 'Sending…' : <>Request access <span className="arr">→</span></>}</button>
          </form>
          <p className={`ok${state.err ? ' bad' : ''}`} aria-live="polite">{state.msg}</p>
          <p className="fnote">We only use your email to contact you about Quantum Agent. <a href="./privacy">Privacy policy</a></p>
        </div>
      </div>
    </section>
  )
}
