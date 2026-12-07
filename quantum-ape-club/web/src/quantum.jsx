import { useEffect, useRef, useState } from 'react'
import { Ape } from './ui.jsx'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Hero ape in superposition: two apes overlap and jitter, a measurement sweeps
 * across, and the picture collapses to one of them. Then the next pair.
 */
export function SuperpositionHero({ ids }) {
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState('superposed') // superposed → measuring → collapsed
  const [winner, setWinner] = useState(0)
  const a = ids[(i * 2) % ids.length]
  const b = ids[(i * 2 + 1) % ids.length]

  useEffect(() => {
    if (reduced()) { setPhase('collapsed'); return }
    const t = { superposed: 2400, measuring: 650, collapsed: 2200 }[phase]
    const timer = setTimeout(() => {
      if (phase === 'superposed') setPhase('measuring')
      else if (phase === 'measuring') { setWinner(Math.random() < 0.5 ? 0 : 1); setPhase('collapsed') }
      else { setI((x) => x + 1); setPhase('superposed') }
    }, t)
    return () => clearTimeout(timer)
  }, [phase])

  const shown = winner ? b : a
  const label = phase === 'superposed'
    ? <>|ψ⟩ = 0.71|#{a}⟩ + 0.71|#{b}⟩</>
    : phase === 'measuring' ? <>Measuring…</> : <>Collapsed → #{shown}</>

  return (
    <div className={`qhero q-${phase}`}>
      {phase === 'collapsed'
        ? <Ape id={shown} className="qhero-main" />
        : <>
          <Ape id={a} className="qhero-main" />
          <Ape id={b} className="qhero-ghost" alt="" />
        </>}
      {phase === 'measuring' && <span className="qhero-scan" />}
      <div className="hero-tag mono">{label}</div>
    </div>
  )
}

/** Numbers flicker through random digits for a moment whenever they change. */
export function QNum({ children }) {
  const text = String(children)
  const [shown, setShown] = useState(text)
  const prev = useRef(text)

  useEffect(() => {
    if (prev.current === text) return
    prev.current = text
    if (reduced()) { setShown(text); return }
    let n = 0
    const t = setInterval(() => {
      n++
      if (n > 8) { clearInterval(t); setShown(text); return }
      setShown(text.replace(/\d/g, () => String(Math.floor(Math.random() * 10))))
    }, 45)
    return () => clearInterval(t)
  }, [text])

  return <span className="qnum">{shown}</span>
}

/** Small atom orbit drawn around the logo ape. */
export function Orbit() {
  return (
    <svg className="orbit" viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="32" rx="30" ry="11" />
      <ellipse cx="32" cy="32" rx="30" ry="11" transform="rotate(60 32 32)" />
      <ellipse cx="32" cy="32" rx="30" ry="11" transform="rotate(-60 32 32)" />
      <rect width="4" height="4" x="-2" y="-2" className="electron">
        <animateMotion dur="2.6s" repeatCount="indefinite" path="M62 32a30 11 0 1 1-60 0a30 11 0 1 1 60 0" rotate="0" />
      </rect>
    </svg>
  )
}

/** Thin ψ wave packet used as a quiet divider. */
export function Psi({ className = '' }) {
  const pts = []
  for (let x = 0; x <= 400; x += 2) {
    const env = Math.exp(-(((x - 200) / 90) ** 2))
    pts.push(`${x},${(20 + 15 * env * Math.sin((x - 200) / 9)).toFixed(1)}`)
  }
  return (
    <svg className={`psi ${className}`} viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts.join(' ')} />
    </svg>
  )
}
