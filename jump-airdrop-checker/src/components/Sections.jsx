const ext = { target: "_blank", rel: "noopener noreferrer" };

export function Header() {
  return (
    <header className="top">
      <div className="brand">
        <div className="mark" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0B1020" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l7-6.5L19 13" strokeWidth="2.6" />
            <path d="M5 18.5l7-6.5 7 6.5" strokeWidth="2.6" opacity="0.45" />
          </svg>
        </div>
        <div><b>$JUMP Airdrop Checker</b><small>Unofficial · community tool</small></div>
      </div>
      <nav className="links">
        <a className="keep" href="https://jumper.exchange/profile" {...ext}>Official profile ↗</a>
      </nav>
    </header>
  );
}

export function MethodNote() {
  return (
    <div className="faq method">
      <details>
        <summary>How this estimate works</summary>
        <div className="method-body">
          <p>
            Your pro-rata share of a modelled pool, split only across the Level 10+ cohort
            (500+ XP), then valued at the $0.075 sale price and the $0.1327 pre-market indication.
          </p>
          <div className="formula">estimated $JUMP = your XP ÷ 88,039,883 eligible XP × pool (50M / 100M / 200M)</div>
          <p className="fine">
            Pools model 5% / 10% / 20% of the 1B supply, paid from the 33.33% community bucket.
            Below 500 XP no number is shown — the model assumes a Level 10 cutoff. Level and rank
            are approximate. Unofficial estimate, not a promise: Jumper has not confirmed a cutoff,
            a conversion rate, a snapshot date, or a claim portal.
          </p>
        </div>
      </details>
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap foot-inner">
        <p className="fine">
          Independent, unofficial community tool — not affiliated with, endorsed by, or operated by
          Jumper or LI.FI. Nothing here is financial advice. Never enter a seed phrase or private key
          into any airdrop checker — that is always a scam.
        </p>
        <div className="foot-links">
          <a href="https://jumper.exchange" {...ext}>jumper.exchange</a>
          <a href="https://jumper.exchange/profile" {...ext}>Profile</a>
          <a href="https://x.com/jumperapp" {...ext}>@jumperapp</a>
        </div>
      </div>
    </footer>
  );
}
