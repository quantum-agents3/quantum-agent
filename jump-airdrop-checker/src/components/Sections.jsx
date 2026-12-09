import { useEffect, useRef, useState } from "react";
import { fmt } from "../lib/model.js";
import { Fine } from "./Disclaimer.jsx";

const ext = { target: "_blank", rel: "noopener noreferrer" };

const TOKENOMICS = [
  { name: "Community", amount: 333_300_000, pct: 33.33, color: "#C6F135" },
  { name: "Investors", amount: 260_700_000, pct: 26.07, color: "#8FA3FF" },
  { name: "Treasury", amount: 219_000_000, pct: 21.9, color: "#5BD1C9" },
  { name: "Team", amount: 147_000_000, pct: 14.7, color: "#FFB547" },
  { name: "Public sale (Legion)", amount: 40_000_000, pct: 4.0, color: "#FF8FB1" },
];

function SecHead({ eyebrow, title, children }) {
  return (
    <div className="sec-head">
      <div className="eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

function Item({ title, children }) {
  return <div><b>{title}</b>{children}</div>;
}

export function Tokenomics() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <section className="sec card" id="tokenomics">
      <SecHead eyebrow="Confirmed numbers" title="$JUMP tokenomics">1,000,000,000 $JUMP fixed supply. Allocation by bucket:</SecHead>
      <div className="bars" ref={ref}>
        {TOKENOMICS.map((t) => (
          <div className="bar-row" key={t.name}>
            <span>{t.name}</span>
            <div className="t"><i style={{ background: t.color, width: shown ? `${(t.pct / 33.33) * 100}%` : 0 }} /></div>
            <span className="p">{t.pct.toFixed(2)}%</span>
          </div>
        ))}
      </div>
      <div className="tbl-wrap">
        <table>
          <thead><tr><th>Bucket</th><th className="r">$JUMP</th><th className="r">Share</th></tr></thead>
          <tbody>
            {TOKENOMICS.map((t) => (
              <tr key={t.name}>
                <td><span className="dot" style={{ background: t.color }} />{t.name}</td>
                <td className="r">{fmt(t.amount)}</td>
                <td className="r">{t.pct.toFixed(2)}%</td>
              </tr>
            ))}
            <tr><td><strong>Total supply</strong></td><td className="r"><strong>1,000,000,000</strong></td><td className="r"><strong>100%</strong></td></tr>
          </tbody>
        </table>
      </div>
      <div className="k" style={{ marginTop: 16 }}>
        <div><span>Sale price / FDV</span><b>$0.075 / $75M</b></div>
        <div><span>Legion pledged</span><b>$48.6M</b></div>
        <div><span>Participants</span><b>9,690</b></div>
        <div><span>Hard cap</span><b>$3M</b></div>
      </div>
      <div className="list">
        <Item title="Legion public sale">$48.6M pledged; 9,690 participants chased a $3M hard cap (29 Sep – 2 Oct 2026). ~55% of accepted sale allocation went to existing community wallets, weighted by Loyalty Pass ranking.</Item>
        <Item title="Vesting">Public sale: 50% at TGE, the rest linearly over 4 months. Investors unlock from month 12, team from month 24.</Item>
        <Item title="Still unannounced: TGE date and claim">No exact TGE date, no XP conversion rate, no snapshot and no official claim checker have been published. Anyone selling you one today is guessing.</Item>
      </div>
    </section>
  );
}

export function Estimate() {
  return (
    <section className="sec card" id="estimate">
      <SecHead eyebrow="Model" title="Where the estimate comes from">The estimate is <strong>not</strong> “your share of the full 33.33%”.</SecHead>
      <p className="para">
        The airdrop pool is a share of total supply, paid out of the 33.33% community bucket (333.3M $JUMP). The full
        bucket will not go to XP holders alone — it must also cover Jumper Perps incentives and future community
        programs, and Jumper has published no sub-split. The pool is split pro-rata only across the Level 10+ cohort:{" "}
        <strong className="num">88,039,883</strong> eligible XP held by <strong className="num">~86,270</strong> wallets (6 Oct 2026 snapshot).
      </p>
      <p className="para">
        Comparable bridge/aggregator drops: LayerZero's bucket was 38.3% yet 8.5% of supply reached points/activity
        holders at TGE; Wormhole paid 6.17% out of a 17% bucket; deBridge paid 6%; Jupiter 10%. Bridge/aggregator drops
        cluster at 6–10% of total supply. So this checker models the XP pool as 5% / 10% / 20% of total supply = 50M /
        100M / 200M $JUMP (roughly 15% / 30% / 60% of the community bucket), split only among Level 10+ wallets.
      </p>
      <div className="tbl-wrap">
        <table>
          <thead><tr><th>Scenario</th><th className="r">$JUMP / 1,000 XP</th><th className="r">@ $0.075 sale</th><th className="r">@ $0.1327 pre-mkt</th></tr></thead>
          <tbody>
            <tr><td>Conservative<small>Pool 50M $JUMP (5% of supply) ÷ 88,039,883 XP</small></td><td className="r">568</td><td className="r">$42.59</td><td className="r">$75.36</td></tr>
            <tr><td>Base<small>Pool 100M $JUMP (10% of supply)</small></td><td className="r">1,136</td><td className="r">$85.19</td><td className="r">$150.73</td></tr>
            <tr><td>Optimistic<small>Pool 200M $JUMP (20% of supply)</small></td><td className="r">2,272</td><td className="r">$170.38</td><td className="r">$301.45</td></tr>
          </tbody>
        </table>
      </div>
      <div className="list">
        <Item title="Why Level 10+ only? · 500+ XP · ~86K wallets">~82% of all wallets sit below 100 XP and ~1.9M sit below 50 XP — the zone any sybil filter or minimum-XP cutoff would remove first. Jumper has not officially confirmed any cutoff.</Item>
        <Item title="Eligible XP denominator · 88,039,883 XP">Total XP held by the 86,270 Level 10+ wallets in the 6 Oct 2026 community snapshot — 35.22% of all ~250M XP, held by just 3.06% of wallets. XP has kept accruing since October, so a real future denominator would be larger and per-XP values smaller.</Item>
        <Item title="Pre-market price anchor · $0.1327 · $132.7M FDV">Aspecta pre-market indication checked live on 6 Dec 2026 (opened 12 Oct 2026 at $120M FDV). Volume is thin — treat it as a soft signal next to the official $0.075 Legion sale price, not as a market price.</Item>
      </div>
      <Fine />
    </section>
  );
}

const BANDS = [
  { id: "top", title: "#1 wallet worldwide · ~7,900 XP · Level 47", body: "Exactly one wallet sits at the very top of the Pass (7,813 XP on 11 Sep, ~7,900 XP by 24 Sep). The highest tier is a single address.", wallets: "1", xp: "~7,900" },
  { id: "l10", title: "Level 10+ (500+ XP) — modelled eligible", body: "Just 3.06% of all wallets, holding 35.22% of all XP. This is the cohort the estimate is built on.", wallets: "86,270", xp: "88.0M" },
  { id: "l6", title: "Level 6+ (100+ XP)", body: "Above the “100 XP wall” — 71.11% of all XP. Around 82% of all wallets sit below this line.", wallets: "494,950", xp: "177.8M" },
  { id: "l4", title: "Level 4+ (50+ XP)", body: "82.39% of all XP. Below this line sit ~1.9M wallets — the sybil / inactive zone a cutoff would filter first.", wallets: "904,630", xp: "206.0M" },
  { id: "low", title: "Below 50 XP", body: "Average wallet: 89 XP · median 30 XP, across ~2.81M wallets and ~250M total XP (6 Oct 2026). Half of all wallets hold 30 XP or less.", wallets: "~1.9M", xp: "—" },
];

export function Distribution({ youBand }) {
  return (
    <section className="sec card" id="distribution">
      <SecHead eyebrow="Community snapshots" title="XP distribution — where the top wallets sit" />
      <p className="note">
        Jumper doesn't publish an official public top-wallets table, so beware sites showing invented “top 10” lists.
        The bands below come from community snapshots of Jumper's Loyalty Pass leaderboard — the 11 Sep, 24 Sep and
        6 Oct 2026 snapshots agree with each other — but they are community measurements, not official Jumper
        publications. <a href="https://jumper.exchange/profile" {...ext}>Check your own live rank on the official profile leaderboard →</a>
      </p>
      <div className="tbl-wrap">
        <table>
          <thead><tr><th>Band</th><th className="r">Wallets</th><th className="r">XP held</th></tr></thead>
          <tbody>
            {BANDS.map((b) => (
              <tr key={b.id} className={youBand === b.id ? "you" : ""}>
                <td>{b.title}<span className="youtag">YOU</span><small>{b.body}</small></td>
                <td className="r">{b.wallets}</td>
                <td className="r">{b.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="k" style={{ marginTop: 16, marginBottom: 0 }}>
        <div><span>Perps early access</span><b>Top 2,500 XP</b></div>
        <div><span>xPerps weekly pool</span><b>1M / week</b></div>
        <div><span>Non-EVM XP link</span><b>33% credit</b></div>
      </div>
      <div className="list">
        <Item title="Perps early access">Jumper Perps early access was expanded to the top 2,500 XP holders.</Item>
        <Item title="xPerps weekly pool">Perps points are distributed weekly. Loyalty Pass level boosts your share: 1.10× at L10–14, 1.15× at L15–24, 1.20× at L25+.</Item>
        <Item title="Non-EVM XP link">XP earned on Solana, Sui, Tron or Bitcoin wallets could be linked to an EVM wallet for a one-time credit of 33% of that XP.</Item>
      </div>
    </section>
  );
}

const STEPS = [
  ["Live XP lookup", "Your browser fetches your XP and leaderboard position from Jumper's public Loyalty Pass leaderboard data. A wallet address is public, read-only information. If the live call is unreachable from your network, manual XP entry takes over. Results are cached in this tab, so repeat checks are instant."],
  ["Level 10 gate", "The estimate model only counts Level 10+ wallets (500+ XP), the cohort expected to remain eligible if Jumper applies a minimum-XP cutoff, as the sub-100 XP zone is where sybil filtering concentrates. Below 500 XP, the checker shows no allocation number. Jumper has not officially confirmed this or any cutoff."],
  ["Allocation estimate", "Your pro-rata share of the chosen pool scenario (5% / 10% / 20% of total supply, paid from the community bucket), divided only across the Level 10+ cohort's 88,039,883 XP. Valued at both the $0.075 sale price and the $0.1327 pre-market indication."],
];

export function HowItWorks() {
  return (
    <section className="sec card" id="how">
      <SecHead eyebrow="Method" title="How this checker works" />
      <div className="steps">
        {STEPS.map(([t, p], i) => (
          <div className="step" key={t}><div className="n">{i + 1}</div><h3>{t}</h3><p>{p}</p></div>
        ))}
      </div>
      <div className="formula">estimated $JUMP = your XP ÷ 88,039,883 eligible XP × pool scenario (50M / 100M / 200M $JUMP)</div>
    </section>
  );
}

const FAQS = [
  ["Is the $JUMP airdrop officially confirmed?", "The $JUMP token and its 33.33% community allocation are confirmed, and Jumper has said XP will play a role in community distribution. But as of December 2026, no free-airdrop formula, snapshot date, conversion rate or claim portal has been officially announced. This page never presents the estimate as an official allocation."],
  ["Why did the live lookup fail for my wallet?", "The live lookup reads Jumper's public leaderboard data from your browser. If your network or an ad-blocker blocks that call, or the leaderboard service rate-limits it, use “Enter your XP manually” — open jumper.exchange/profile, connect your wallet there, and copy the XP number into this checker. Tier, rank band and estimate are then computed locally with the same model. A wallet with no Loyalty Pass activity at all correctly shows 0 XP."],
  ["Is the estimate my share of the full 33.33% community bucket?", "No — and any checker that promises that is misleading you. The 33.33% bucket (333.3M $JUMP) is labelled only “distributed to the community” in Jumper's Legion sale document; it must also cover Jumper Perps incentives and future programs, and no XP-specific share has ever been published. Comparable bridge/aggregator launches (LayerZero 8.5%, Wormhole 6.17%, deBridge 6%, Jupiter 10% of total supply) are why this checker models the XP pool at 5% / 10% / 20% of total supply instead."],
  ["Why does the checker show no allocation below 500 XP?", "The model assumes a Level 10 (500 XP) eligibility cutoff — the most-discussed cutoff in the community, because ~82% of wallets sit below 100 XP and airdrops typically filter that zone as sybil/inactive. This is an expectation, NOT an official Jumper rule: no cutoff has been announced. If Jumper ends up rewarding lower levels too, sub-500 XP wallets would receive something — this checker simply doesn't speculate on it."],
  ["What about xPerps points?", "xPerps are a separate Jumper Perps points program (2.4M points had been distributed by 10 Nov 2026, at ~1M per week since). Jumper has announced no xPerps → $JUMP conversion and no statement that xPerps and Loyalty XP share one pool — Perps launched with its own unquantified “$JUMP incentives”, which if anything would come out of the same community bucket and shrink the XP-only share. This checker therefore does not merge xPerps into the XP estimate; your Pass level only boosts xPerps earnings (1.10× at L10–14, 1.15× at L15–24, 1.20× at L25+)."],
  ["How do I earn more XP before TGE?", "Swaps and bridges on Jumper earn XP (calculated monthly, credited in the first week of the following month), Missions pay 5–30 XP each, Jumper Earn deposits pay XP, and Perps trading earns separate xPerps points boosted by your Pass level. Consistency across months and chains weighs more than one big swap."],
  ["Is it safe to paste my wallet address here?", "Yes. A public address is read-only information — this page never asks you to connect a wallet, sign a message or enter a seed phrase. Never enter a seed phrase or private key into any “airdrop checker” — that is always a scam."],
  ["When is TGE?", <>Jumper has guided Q4 2026 with no exact date published. Watch the official <a href="https://x.com/jumperapp" {...ext}>@jumperapp</a> account — dates posted anywhere else are speculation.</>],
];

export function Faq() {
  return (
    <section className="sec faq" id="faq">
      <SecHead eyebrow="FAQ" title="Straight answers" />
      {FAQS.map(([q, a]) => (
        <details key={q}><summary>{q}</summary><p>{a}</p></details>
      ))}
    </section>
  );
}

const FACTS = [
  ["$JUMP confirmed", ""], ["1B fixed supply", ""], ["TGE expected Q4 2026", "a"], ["No exact date yet", "a"],
  ["Official allocation not published", "a"], ["Sale price $0.075 · $75M FDV", ""], ["Community bucket 33.33%", ""],
  ["Estimate model: Level 10+ (500+ XP) only", "a"], ["No wallet connection, ever", ""],
];

export function Ticker() {
  const items = [...FACTS, ...FACTS];
  return (
    <div className="ticker" aria-label="Key facts">
      <div className="ticker-track">
        {items.map(([t, c], i) => <span key={i} aria-hidden={i >= FACTS.length}><i className={c} />{t}</span>)}
      </div>
    </div>
  );
}

export function Header() {
  return (
    <header className="top">
      <div className="brand">
        <div className="mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 16l7-9 7 9" stroke="#0B1020" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div><b>$JUMP Airdrop Checker</b><small>Unofficial · community tool</small></div>
      </div>
      <nav className="links">
        <a href="#tokenomics">Tokenomics</a>
        <a href="#estimate">Estimate</a>
        <a href="#distribution">Distribution</a>
        <a href="#faq">FAQ</a>
        <a className="keep" href="https://jumper.exchange/profile" {...ext}>Official profile ↗</a>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <div className="hero">
      <div className="eyebrow">Jumper Loyalty Pass · $JUMP</div>
      <h1>Where does your XP <em>land</em> in the $JUMP drop?</h1>
      <p>Paste a public wallet address to see your Loyalty Pass XP, an approximate level and rank, and a transparent, unofficial Level 10+ allocation estimate. No wallet connection, no signatures, ever.</p>
      <div className="chips">
        <span className="chip"><i />$JUMP token confirmed · 1B supply</span>
        <span className="chip warn"><i />TGE expected Q4 2026 · date not announced</span>
        <span className="chip warn"><i />Official allocation not published yet</span>
        <span className="chip warn"><i />Estimate model: Level 10+ (500+ XP) only</span>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap cols">
        <div>
          <h4>Disclaimer</h4>
          <p>This is an independent, unofficial community tool. It is not affiliated with, endorsed by, or operated by Jumper or LI.FI. Unofficial estimate, not a promise. Jumper has not confirmed a Level 10 cutoff, a conversion rate, a snapshot date, or a claim portal. Nothing here is financial advice.</p>
          <p>Never enter a seed phrase or private key into any airdrop checker — that is always a scam.</p>
        </div>
        <div>
          <h4>Links</h4>
          <ul>
            <li><a href="https://jumper.exchange" {...ext}>jumper.exchange</a></li>
            <li><a href="https://jumper.exchange/profile" {...ext}>jumper.exchange/profile</a></li>
            <li><a href="https://x.com/jumperapp" {...ext}>@jumperapp on X</a></li>
            <li><a href="https://jumper-xp-calculator.vercel.app/" {...ext}>jumper-xp-calculator.vercel.app</a></li>
            <li><a href="https://perp-tool.vercel.app/jumper" {...ext}>perp-tool.vercel.app</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
