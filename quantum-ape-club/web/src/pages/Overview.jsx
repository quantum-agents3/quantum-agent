import { deployed, opensea, xUrl } from '../chain.js'
import { Ape, Bar, OpenSeaLink, XLogo, Panel, Stat, fmt, fmtEth, fmtToken, useIds } from '../ui.jsx'
import { Psi, SuperpositionHero } from '../quantum.jsx'
import { SUPPLY, traitCounts } from '../art/ape.js'

const STATES = [
  ['Superposition', 'A faint second self flickers beside it, then collapses back.'],
  ['Entangled', 'Eyes and a particle pair change colour together, in sync.'],
  ['Tunneling', 'Slices of the ape blink out of existence for an instant.'],
  ['Collapsed', 'Measured and perfectly still. The rarest state.'],
]

export default function Overview({ data, go }) {
  const hero = useIds(24, 41, 167)
  const strip = useIds(14, 5, 211)
  const minted = data.minted ?? 0

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Genesis · 1,997 apes · Robinhood Chain</p>
          <h1>Quantum apes.<br /><span className="ink">Built to farm.</span></h1>
          <p className="lede">
            Every ape exists in superposition until you mint it. Measure one free,
            entangle it in the vault, and it farms <b>$QAPE</b> every second.
          </p>
          <div className="cta">
            <button className="btn btn-lg" onClick={() => go('mint')}>Mint now</button>
            <button className="btn btn-lg btn-ghost" onClick={() => go('stake')}>Entangle & farm</button>
            <OpenSeaLink href={opensea} className="btn btn-lg btn-ghost os-btn">OpenSea</OpenSeaLink>
            <a className="btn btn-lg btn-ghost x-btn" href={xUrl} target="_blank" rel="noreferrer"><XLogo size={16} /> Follow</a>
          </div>
          <Psi className="hero-psi" />
        </div>
        <div className="hero-art">
          <SuperpositionHero ids={hero} />
        </div>
      </section>

      <div className="stats">
        <Stat big label="Supply" value="1,997" sub="Fixed, forever" />
        <Stat big label="Minted" value={deployed ? fmt(minted) : '—'} sub={deployed ? `${fmt(1997 - minted)} left` : 'Mint not live yet'} />
        <Stat big label="Mint price" value="$0.10" sub={data.unit ? `≈ ${fmtEth(data.unit)} ETH` : 'Paid in ETH'} />
        <Stat big label="Per wallet" value="6" sub="1st free for eligible wallets" />
      </div>

      {deployed && (
        <Panel title="Mint progress" right={<span className="mono">{((minted / 1997) * 100).toFixed(1)}%</span>}>
          <Bar value={minted} max={1997} />
        </Panel>
      )}

      <div className="grid-3">
        <Panel title="01 · Measure" className="step">
          <p>Mint 1 to 6. Each ape is $0.10 in ETH, and eligible wallets get their first one free. At reveal, each one collapses into its final form.</p>
        </Panel>
        <Panel title="02 · Entangle" className="step">
          <p>Stake your apes in the vault. They stay yours; unstake any time and they come straight back.</p>
        </Panel>
        <Panel title="03 · Farm" className="step">
          <p>23.76M $QAPE streams out to stakers, split equally per ape. {data.daily ? <>Right now: <b className="mono">{fmtToken(data.daily, 1)}</b> per ape per day.</> : 'Fewer apes staked, bigger share each.'}</p>
        </Panel>
      </div>

      <Panel title="Quantum states" right={<span className="mono muted">every ape has one</span>}>
        <div className="states">
          {STATES.map(([name, text]) => (
            <div key={name} className="state">
              <div className="state-head"><b>{name}</b><span className="mono">{((traitCounts().state[name] / SUPPLY) * 100).toFixed(1)}%</span></div>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="strip" aria-hidden="true">
        {strip.map((id) => <Ape key={id} id={id} size={112} />)}
      </div>
    </>
  )
}
