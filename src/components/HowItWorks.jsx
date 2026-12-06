import { useEffect, useRef, useState } from 'react'
import StageCanvas from './StageCanvas.jsx'
import Split from './Split.jsx'

const STEPS = [
  ['Superposition', 'One task fans out to many agents at once. Each gets a different strategy, model or tool budget, so the search covers far more ground than one chain of thought.'],
  ['Interference', "Agents score and critique each other's work. Plans that agree and pass checks gain weight; contradictions and failed tool calls lose it."],
  ['Measurement', 'When confidence crosses your threshold, the system collapses to one answer and shows the trace: which agents won, what they checked, and why.'],
]

export default function HowItWorks() {
  const [on, setOn] = useState(0)
  const refs = useRef([])
  useEffect(() => {
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) setOn(+e.target.dataset.i)
    }, { rootMargin: '-45% 0px -45% 0px' })
    refs.current.forEach(el => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <section className="band" id="how">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// how it works</span><h2><Split text="Three stages, borrowed from quantum computing" /></h2></div>
          <p>We don't run on a quantum computer. We borrow its best idea: hold many possibilities at once, let them interfere, and only measure at the end.</p>
        </div>
        <div className="story">
          <div className="viz glass">
            <div className="dots">{STEPS.map((_, i) => <i key={i} className={i <= on ? 'on' : ''} />)}</div>
            <StageCanvas stage={on} />
            <span className="vlabel">stage {on + 1}/3 · {STEPS[on][0].toLowerCase()}</span>
          </div>
          <div className="steps">
            {STEPS.map(([title, text], i) => (
              <div key={title} ref={el => (refs.current[i] = el)} data-i={i} className={`step${on === i ? ' on' : ''}`}>
                <span className="k">stage {i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
