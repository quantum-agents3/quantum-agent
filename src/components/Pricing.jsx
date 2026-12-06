import { TIERS } from '../data.js'
import Split from './Split.jsx'

export default function Pricing() {
  return (
    <section className="band pt0" id="pricing">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// pricing</span><h2><Split text="Pay for the branches you run" /></h2></div>
          <p>Start free. Scale the number of parallel agents when your work needs more coverage.</p>
        </div>
        <div className="price">
          {TIERS.map((t, i) => (
            <div key={t.name} className={`tier glass${t.hot ? ' hot' : ''}`} data-r style={{ '--d': `${i * 0.1}s` }}>
              {t.hot && <span className="ring" aria-hidden="true" />}
              {t.hot && <span className="badge">Most teams pick this</span>}
              <h3>{t.name}</h3>
              <div className="amt">{t.amt} <small>{t.per}</small></div>
              <ul>{t.items.map(x => <li key={x}>{x}</li>)}</ul>
              <a className={`btn${t.hot ? ' glow' : ''}`} href="#join">{t.cta}</a>
            </div>
          ))}
        </div>
        <p className="note">Plans and prices are sample figures for this concept site.</p>
      </div>
    </section>
  )
}
