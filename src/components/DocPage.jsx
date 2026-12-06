import Logo from './Logo.jsx'
import ThemeButton from './ThemeButton.jsx'

const PAGES = [
  ['docs', 'Docs'],
  ['faq', 'FAQ'],
  ['risk', 'Risk'],
  ['terms', 'Terms'],
  ['privacy', 'Privacy'],
]

// Shared layout for the standalone pages (docs, faq, risk, terms, privacy).
export default function DocPage({ page, tag, title, lead, summary, notice, sections, children }) {
  return (
    <>
      <nav className="scrolled pnav">
        <a className="logo" href="./" aria-label="Quantum Agent home">
          <Logo size={26} />
          <span>Quantum Agent</span>
        </a>
        <div className="links">
          {PAGES.map(([id, label]) => (
            <a key={id} href={`./${id}`} aria-current={id === page ? 'page' : undefined}>{label}</a>
          ))}
        </div>
        <ThemeButton />
        <a className="btn sm" href="./">← Back to site</a>
      </nav>
      <main className="band policy">
        <div className="wrap">
          <header className="phead">
            <span className="tag">{tag}</span>
            <h1>{title}</h1>
            <p className="soft">{lead}</p>
          </header>
          <div className="pbody">
            {sections && (
              <aside className="ptoc" aria-label="On this page">
                <span className="k">On this page</span>
                {sections.map(([id, h]) => <a key={id} href={`#${id}`}>{h}</a>)}
              </aside>
            )}
            <article className="pdoc glass">
              {notice && <p className="pnote">{notice}</p>}
              {summary && <p className="psum">{summary}</p>}
              {children}
              {sections && sections.map(([id, h, body]) => (
                <section key={id} id={id}>
                  <h2>{h}</h2>
                  {body}
                </section>
              ))}
            </article>
          </div>
        </div>
      </main>
    </>
  )
}
