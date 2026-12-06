import { USES } from '../data.js'
import Split from './Split.jsx'

export default function UseCases() {
  return (
    <section className="band pt0">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// use cases</span><h2><Split text="Built for work where being wrong is expensive" /></h2></div>
        </div>
        <div className="uses">
          {USES.map(([title, text], i) => (
            <div className="use glass" key={title} data-r style={{ '--d': `${i * 0.08}s` }}>
              <span className="n">0{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
