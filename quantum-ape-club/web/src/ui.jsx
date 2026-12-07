import { useEffect, useMemo, useState } from 'react'
import { formatEther } from 'viem'
import { apeSvg, artOf, hiddenSvg } from './art/ape.js'

const urls = new Map()
/** Object URL for ape `id` (cached), so 100s of <img> share one parsed SVG each. */
export function apeUrl(id) {
  if (!urls.has(id)) {
    const svg = id === 0 ? hiddenSvg() : apeSvg(id)
    urls.set(id, URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })))
  }
  return urls.get(id)
}

export function Ape({ id, size, className = '', alt }) {
  return (
    <img
      className={`ape ${className}`}
      src={apeUrl(id)}
      width={size}
      height={size}
      alt={alt ?? (id ? `Quantum Ape #${id}` : 'Unrevealed ape')}
      loading="lazy"
      draggable="false"
    />
  )
}

/** A minted token: hidden until reveal, then its shuffled art. */
export function TokenApe({ id, data, size }) {
  const art = data.revealed ? artOf(id, data.offset) : 0
  return <Ape id={art} size={size} alt={`Quantum Ape #${id}`} />
}

/** Cycles through apes: used where no specific ape is meant. */
export function ApeCycle({ ids, every = 1400, size, className }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((x) => (x + 1) % ids.length), every)
    return () => clearInterval(t)
  }, [ids.length, every])
  return <Ape id={ids[i]} size={size} className={className} />
}

export const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d })

export function fmtEth(wei, sig = 4) {
  if (wei == null) return '—'
  const v = Number(formatEther(wei))
  if (v === 0) return '0'
  if (v >= 1) return fmt(v, 4)
  return v.toPrecision(sig).replace(/\.?0+$/, '')
}

export function fmtToken(wei, d = 2) {
  if (wei == null) return '—'
  return fmt(Number(formatEther(wei)), d)
}

export const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '')

export function Stat({ label, value, sub, big }) {
  return (
    <div className={`stat${big ? ' big' : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export function Panel({ title, right, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || right) && (
        <header className="panel-head">
          <h3>{title}</h3>
          {right}
        </header>
      )}
      {children}
    </section>
  )
}

export function Bar({ value, max, segments }) {
  if (segments) {
    return (
      <div className="bar">
        {segments.map((s) => <span key={s.label} className={`seg ${s.tone || ''}`} style={{ width: `${s.pct}%` }} />)}
      </div>
    )
  }
  const pct = max ? Math.min(100, (value / max) * 100) : 0
  return <div className="bar"><span className="seg" style={{ width: `${pct}%` }} /></div>
}

/** A run of apes for decoration; ids picked once. */
export function useIds(n, from = 1, step = 137) {
  return useMemo(() => Array.from({ length: n }, (_, i) => ((from + i * step) % 1997) + 1), [n, from, step])
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast || toast.kind === 'pending') return
    const t = setTimeout(onClose, 6000)
    return () => clearTimeout(t)
  }, [toast, onClose])
  if (!toast) return null
  return (
    <div className={`toast ${toast.kind}`} role="status">
      <span className="toast-dot" />
      <div>
        <strong>{toast.title}</strong>
        {toast.body && <p>{toast.body}</p>}
      </div>
      {toast.kind !== 'pending' && <button className="toast-x" onClick={onClose} aria-label="Close">×</button>}
    </div>
  )
}
