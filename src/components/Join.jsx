import { useState } from 'react'

export default function Join() {
  const [msg, setMsg] = useState('')
  return (
    <section className="band pt0" id="join">
      <div className="wrap">
        <div className="final glass" data-r>
          <div className="glowball" aria-hidden="true" />
          <span className="tag">// early access</span>
          <h2>Stop betting on a <span className="grad">single</span> chain of thought.</h2>
          <p className="soft mt16">Join the early access list and we'll set up your first swarm with you.</p>
          <form onSubmit={e => { e.preventDefault(); setMsg('Thanks. This is a concept page, so no request was sent.') }}>
            <label htmlFor="email" className="flabel">Work email</label>
            <input id="email" type="email" required placeholder="name@company.com" />
            <button className="btn glow" type="submit">Request access <span className="arr">→</span></button>
          </form>
          <p className="ok" aria-live="polite">{msg}</p>
        </div>
      </div>
    </section>
  )
}
