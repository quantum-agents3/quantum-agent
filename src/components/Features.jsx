import { FEATURES } from '../data.js'
import Split from './Split.jsx'

const SIZE = ['wide', '', '', '', '', 'wide']

export default function Features() {
  return (
    <section className="band" id="features">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// platform</span><h2><Split text="One platform for parallel reasoning" /></h2></div>
          <p>Everything you need to run agent swarms in production, from tool access to audit trails.</p>
        </div>
        <div className="bento">
          {FEATURES.map(([title, d, text], i) => (
            <div key={title} className={`glass ${SIZE[i]}`} data-r style={{ '--d': `${(i % 3) * 0.08}s` }}>
              <div className="ico">
                <svg viewBox="8 8 28 28" aria-hidden="true"><path d={d} fill="none" stroke="#4df3ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              {i === 0 && (
                <div className="mini" aria-hidden="true">
                  {Array.from({ length: 24 }, (_, k) => <i key={k} style={{ animationDelay: `${(k * 0.13) % 1.6}s`, height: `${30 + ((k * 37) % 70)}%` }} />)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
