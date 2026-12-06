import { useEffect, useState } from 'react'
import { isLite, motionPref, setMotion } from '../perf.js'

const NEXT = { auto: 'lite', lite: 'full', full: 'auto' }

export default function MotionToggle() {
  const [pref, setPref] = useState(motionPref)
  const [lite, setLite] = useState(isLite)
  useEffect(() => {
    const f = () => { setLite(isLite()); setPref(motionPref()) }
    addEventListener('qa:perf', f)
    return () => removeEventListener('qa:perf', f)
  }, [])
  const label = pref === 'auto' ? `Auto · ${lite ? 'lite' : 'full'}` : pref === 'lite' ? 'Lite' : 'Full'
  return (
    <button type="button" className="mbtn" onClick={() => { const n = NEXT[pref]; setMotion(n); setPref(n); setLite(isLite()) }}
      title="Lite motion lowers animation detail for smoother scrolling on slower devices">
      <i className={lite ? 'lite' : ''} aria-hidden="true" />Motion: {label}
    </button>
  )
}
