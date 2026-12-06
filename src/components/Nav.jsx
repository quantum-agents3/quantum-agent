import Logo from './Logo.jsx'
import { NAV } from '../data.js'
import ThemeButton from './ThemeButton.jsx'

export default function Nav() {
  return (
    <>
      <div className="progress" aria-hidden="true" />
      <nav>
        <a className="logo" href="#top" aria-label="Quantum Agent home">
          <Logo size={26} />
          <span>Quantum Agent</span>
        </a>
        <div className="links">
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`}>{label}{id === 'card' && <span className="nsoon">soon</span>}</a>)}
        </div>
        <ThemeButton />
        <button type="button" className="kbtn" onClick={() => window.dispatchEvent(new Event('qa:palette'))} aria-label="Open command palette"><span>⌘K</span></button>
        <a className="btn glow sm" href="#join">Early access</a>
      </nav>
    </>
  )
}
