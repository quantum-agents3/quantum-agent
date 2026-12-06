import { useEffect, useState } from 'react'

const LINES = ['initialising qubit lattice', 'entangling agent pool', 'calibrating interference', 'ready']

function shouldShow() {
  if (typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { if (sessionStorage.getItem('qa-boot')) return false; sessionStorage.setItem('qa-boot', '1') } catch { /* storage blocked: still show once */ }
  return true
}

// Short first-visit boot sequence. Click or any key skips it.
export default function Boot() {
  const [show] = useState(shouldShow)
  const [step, setStep] = useState(0)
  const [gone, setGone] = useState(!show)
  useEffect(() => {
    if (!show) return
    const ids = LINES.map((_, i) => setTimeout(() => setStep(i + 1), 220 + i * 230))
    const end = setTimeout(() => setGone(true), 1400)
    const skip = () => setGone(true)
    addEventListener('keydown', skip, { once: true })
    return () => { ids.forEach(clearTimeout); clearTimeout(end); removeEventListener('keydown', skip) }
  }, [show])
  if (!show) return null
  return (
    <div className={`boot${gone ? ' out' : ''}`} onClick={() => setGone(true)} aria-hidden="true">
      <div className="bootin">
        <div className="bootlogo"><i /><i /><i /></div>
        <div className="bootlines">
          {LINES.slice(0, step).map((l, i) => <div key={l}><span>{i === LINES.length - 1 ? '✓' : '›'}</span> {l}{i < LINES.length - 1 && <em> ok</em>}</div>)}
        </div>
        <div className="bootbar"><i style={{ width: `${(step / LINES.length) * 100}%` }} /></div>
      </div>
    </div>
  )
}
