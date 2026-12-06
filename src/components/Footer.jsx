import Logo from './Logo.jsx'
import MotionToggle from './MotionToggle.jsx'
import Socials from './Socials.jsx'
import { CONTACT_EMAIL } from '../site.js'

const COLS = [
  ['Product', [['how', 'How it works'], ['lab', 'Quantum lab'], ['chat', 'Agent chat'], ['pricing', 'Pricing'], ['card', 'Quantum Card · soon']]],
  ['Developers', [['./docs', 'Docs'], ['api', 'API explorer'], ['calculator', 'Calculator'], ['./faq', 'FAQ']]],
  ['Company', [['join', 'Early access'], ['./risk', 'Risk disclosure'], ['./terms', 'Terms of use'], ['./privacy', 'Privacy policy']]],
]

export default function Footer({ base = '' }) {
  return (
    <footer className="band pt0">
      <div className="wrap">
        <div className="cols">
          <div>
            <a className="logo" href={`${base}#top`}><Logo size={26} />Quantum Agent</a>
            <p className="soft ftext">Parallel reasoning agents that explore, interfere and commit.</p>
          </div>
          {COLS.map(([head, links]) => (
            <div key={head}>
              <h4>{head}</h4>
              {links.map(([id, label]) => <a key={label} href={id.startsWith('./') ? id : `${base}#${id}`}>{label}</a>)}
            </div>
          ))}
        </div>
        <div className="giant" aria-hidden="true">QUANTUM</div>
        <div className="legal">
          <span>© 2026 Quantum Agent</span>
          <MotionToggle />
          <span>Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></span>
        </div>
        <Socials />
      </div>
    </footer>
  )
}
