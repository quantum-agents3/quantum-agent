import { useEffect, useState } from 'react'

const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const GLYPHS = '01<>/\\[]{}=+*#%ψφ∑∆λ'

// Decodes text from random glyphs into the final string whenever `text` changes.
export default function Scramble({ text, className }) {
  const [out, setOut] = useState(text)
  useEffect(() => {
    if (REDUCE) return
    let raf = 0
    const t0 = performance.now(), dur = Math.min(1200, 300 + text.length * 22)
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), f = Math.floor((now - t0) / 40)
      setOut(text.split('').map((ch, i) => (ch === ' ' || i < p * text.length ? ch : GLYPHS[(i * 7 + f * 3) % GLYPHS.length])).join(''))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text])
  return <span className={className}>{REDUCE ? text : out}</span>
}
