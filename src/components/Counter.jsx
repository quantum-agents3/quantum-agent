import { useEffect, useRef, useState } from 'react'
import useInView from '../useInView.js'

const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Counter({ to, prefix = '', suffix = '', ms = 1600 }) {
  const ref = useRef(null)
  const seen = useInView(ref)
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!seen || REDUCE) return
    let raf = 0
    const t0 = performance.now()
    const tick = now => {
      const p = Math.min(1, (now - t0) / ms)
      setV(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to, ms])
  return <span ref={ref} className="num">{prefix}{REDUCE && seen ? to : v}{suffix}</span>
}
