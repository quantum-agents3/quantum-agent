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

/** OpenSea mark (from Simple Icons, CC0): blue disc with the white ship. */
export function OpenSeaLogo({ size = 20 }) {
  return (
    <svg className="os-logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#fff" />
      <path fill="#2081E2" d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.629 0 12 0ZM5.92 12.403l.051-.081 3.123-4.884a.107.107 0 0 1 .187.014c.52 1.169.972 2.623.76 3.528-.088.372-.335.876-.614 1.342a2.405 2.405 0 0 1-.117.199.106.106 0 0 1-.09.045H6.013a.106.106 0 0 1-.091-.163zm13.914 1.68a.109.109 0 0 1-.065.101c-.243.103-1.07.485-1.414.962-.878 1.222-1.548 2.97-3.048 2.97H9.053a4.019 4.019 0 0 1-4.013-4.028v-.072c0-.058.048-.106.108-.106h3.485c.07 0 .12.063.115.132-.026.226.017.459.125.67.206.42.636.682 1.099.682h1.726v-1.347H9.99a.11.11 0 0 1-.089-.173l.063-.09c.16-.231.391-.586.621-.992.156-.274.308-.566.43-.86.024-.052.043-.107.065-.16.033-.094.067-.182.091-.269a4.57 4.57 0 0 0 .065-.223c.057-.25.081-.514.081-.787 0-.108-.004-.221-.014-.327-.005-.117-.02-.235-.034-.352a3.415 3.415 0 0 0-.048-.312 6.494 6.494 0 0 0-.098-.468l-.014-.06c-.03-.108-.056-.21-.09-.317a11.824 11.824 0 0 0-.328-.972 5.212 5.212 0 0 0-.142-.355c-.072-.178-.146-.339-.213-.49a3.564 3.564 0 0 1-.094-.197 4.658 4.658 0 0 0-.103-.213c-.024-.053-.053-.104-.072-.152l-.211-.388c-.029-.053.019-.118.077-.101l1.32.357h.01l.173.05.192.054.07.019v-.783c0-.379.302-.686.679-.686a.66.66 0 0 1 .477.202.69.69 0 0 1 .2.484V6.65l.141.039c.01.005.022.01.031.017.034.024.084.062.147.11.05.038.103.086.165.137a10.351 10.351 0 0 1 .574.504c.214.199.454.432.684.691.065.074.127.146.192.226.062.079.132.156.19.232.079.104.16.212.235.324.033.053.074.108.105.161.096.142.178.288.257.435.034.067.067.141.096.213.089.197.159.396.202.598a.65.65 0 0 1 .029.132v.01c.014.057.019.12.024.184a2.057 2.057 0 0 1-.106.874c-.031.084-.06.17-.098.254-.075.17-.161.343-.264.502-.034.06-.075.122-.113.182-.043.063-.089.123-.127.18a3.89 3.89 0 0 1-.173.221c-.053.072-.106.144-.166.209-.081.098-.16.19-.245.278-.048.058-.1.118-.156.17-.052.06-.108.113-.156.161-.084.084-.15.147-.208.202l-.137.122a.102.102 0 0 1-.072.03h-1.051v1.346h1.322c.295 0 .576-.104.804-.298.077-.067.415-.36.816-.802a.094.094 0 0 1 .05-.03l3.65-1.057a.108.108 0 0 1 .138.103z" />
    </svg>
  )
}

/** "View on OpenSea" link; renders nothing off mainnet. */
export function OpenSeaLink({ href, className = '', children = 'OpenSea' }) {
  if (!href) return null
  return (
    <a className={`os-link ${className}`} href={href} target="_blank" rel="noreferrer">
      <OpenSeaLogo />
      <span>{children}</span>
      <span className="os-arrow" aria-hidden="true">↗</span>
    </a>
  )
}

/** X (Twitter) mark, from Simple Icons (CC0). */
export function XLogo({ size = 16 }) {
  return (
    <svg className="x-logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
    </svg>
  )
}
