import { useState } from 'react'
import Split from './Split.jsx'
import { FAQS } from '../data.js'

export default function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="band pt0" id="faq">
      <div className="wrap faq">
        <div data-r><span className="tag">// faq</span><h2><Split text="Questions people ask first" /></h2><a className="more" href="./faq">See all questions →</a></div>
        <div data-r style={{ '--d': '.1s' }}>
          {FAQS.map(([q, a], i) => (
            <div key={q} className={`qa${open === i ? ' open' : ''}`}>
              <button type="button" aria-expanded={open === i} aria-controls={`qa${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                {q}<span className="pm" aria-hidden="true">+</span>
              </button>
              <div className="ans" id={`qa${i}`} role="region"><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
