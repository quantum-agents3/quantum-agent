import { useEffect, useRef, useState } from 'react'
import { toggleTheme } from '../theme.js'
import { isLite, setMotion } from '../perf.js'

const go = id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const ITEMS = [
  ['Go to', 'How it works', () => go('how'), 'how'],
  ['Go to', 'Quantum state lab', () => go('lab'), 'lab bloch qubit'],
  ['Go to', 'Live demo', () => go('demo'), 'demo'],
  ['Go to', 'Agent chat', () => { go('chat'); setTimeout(() => document.getElementById('ask')?.focus({ preventScroll: true }), 600) }, 'chat ask'],
  ['Go to', 'Swarm calculator', () => go('calculator'), 'cost calculator'],
  ['Go to', 'API & SDK', () => go('api'), 'api sdk docs'],
  ['Go to', 'Platform features', () => go('features'), 'features'],
  ['Go to', 'Quantum Card (coming soon)', () => go('card'), 'card payment spend wallet waitlist'],
  ['Go to', 'Pricing', () => go('pricing'), 'pricing plans'],
  ['Go to', 'FAQ', () => go('faq'), 'faq questions'],
  ['Action', 'Run the swarm demo', () => { go('demo'); setTimeout(() => window.dispatchEvent(new Event('qa:run-demo')), 500) }, 'run'],
  ['Action', 'Ask the agent a question', () => { go('chat'); setTimeout(() => document.getElementById('ask')?.focus({ preventScroll: true }), 600) }, 'question'],
  ['Action', 'Copy Python install command', () => navigator.clipboard?.writeText('pip install quantum-agent').catch(() => {}), 'pip python install'],
  ['Action', 'Request early access', () => { go('join'); setTimeout(() => document.getElementById('email')?.focus({ preventScroll: true }), 600) }, 'signup email'],
  ['Action', 'Switch day / night mode', toggleTheme, 'theme dark light day night mode'],
  ['Action', 'Toggle lite motion', () => setMotion(isLite() ? 'full' : 'lite'), 'performance motion lite smooth fast'],
  ['Go to', 'Swarm trace', () => go('trace'), 'trace timeline'],
  ['Page', 'Docs', () => { location.href = './docs' }, 'documentation quickstart api reference sdk'],
  ['Page', 'All FAQs', () => { location.href = './faq' }, 'questions help'],
  ['Page', 'Risk disclosure', () => { location.href = './risk' }, 'risks limits safety'],
  ['Page', 'Terms of use', () => { location.href = './terms' }, 'legal terms'],
  ['Page', 'Privacy policy', () => { location.href = './privacy' }, 'privacy data legal'],
  ['Action', 'Back to top', () => go('top'), 'top'],
]

export default function Palette() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inp = useRef(null)
  const back = useRef(null)

  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setQ(''); setSel(0); setOpen(o => !o) }
      else if (e.key === 'Escape') setOpen(false)
    }
    const onOpen = () => { setQ(''); setSel(0); setOpen(true) }
    addEventListener('keydown', onKey)
    addEventListener('qa:palette', onOpen)
    return () => { removeEventListener('keydown', onKey); removeEventListener('qa:palette', onOpen) }
  }, [])
  useEffect(() => {
    if (open) { back.current = document.activeElement; setTimeout(() => inp.current?.focus(), 20) }
    else back.current?.focus?.()
  }, [open])

  const list = ITEMS.filter(([, l, , k]) => `${l} ${k}`.toLowerCase().includes(q.toLowerCase()))
  const run = item => { setOpen(false); setTimeout(item[2], 60) }
  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(list.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)) }
    else if (e.key === 'Enter' && list[sel]) run(list[sel])
  }
  if (!open) return null
  return (
    <div className="pal" role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
      <div className="palbox glass">
        <div className="palin"><span aria-hidden="true">⌘</span>
          <input ref={inp} value={q} onChange={e => { setQ(e.target.value); setSel(0) }} onKeyDown={onKey} placeholder="Jump to a section or run an action…" aria-label="Search commands" />
          <kbd>esc</kbd></div>
        <ul role="listbox">
          {list.length ? list.map((it, i) => (
            <li key={it[1]} role="option" aria-selected={i === sel} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => run(it)}>
              <span className="pk">{it[0]}</span>{it[1]}<span className="ret" aria-hidden="true">↵</span>
            </li>
          )) : <li className="empty">No matches</li>}
        </ul>
      </div>
    </div>
  )
}
