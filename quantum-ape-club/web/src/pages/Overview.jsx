import { deployed } from '../chain.js'
import { Ape, ApeCycle, Bar, Panel, Stat, fmt, fmtEth, fmtToken, useIds } from '../ui.jsx'

export default function Overview({ data, go }) {
  const hero = useIds(12, 41, 167)
  const strip = useIds(14, 5, 211)
  const minted = data.minted ?? 0

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Genesis · Robinhood Chain</p>
          <h1>1997 pixel apes.<br /><span className="ink">Built to farm.</span></h1>
          <p className="lede">
            Animated pixel apes living on Robinhood Chain. Your first ape is free.
            Stake it and it farms <b>$QAPE</b> every second.
          </p>
          <div className="cta">
            <button className="btn btn-lg" onClick={() => go('mint')}>Mint now</button>
            <button className="btn btn-lg btn-ghost" onClick={() => go('stake')}>Stake & farm</button>
          </div>
        </div>
        <div className="hero-art">
          <ApeCycle ids={hero} every={1600} className="hero-ape" />
          <div className="hero-tag mono">Live render · 32×32 · animated</div>
        </div>
      </section>

      <div className="stats">
        <Stat big label="Supply" value="1,997" sub="Fixed, forever" />
        <Stat big label="Minted" value={deployed ? fmt(minted) : '—'} sub={deployed ? `${fmt(1997 - minted)} left` : 'Mint not live yet'} />
        <Stat big label="Mint price" value="$0.10" sub={data.unit ? `≈ ${fmtEth(data.unit)} ETH` : 'Paid in ETH'} />
        <Stat big label="Per wallet" value="6" sub="1st one free" />
      </div>

      {deployed && (
        <Panel title="Mint progress" right={<span className="mono">{((minted / 1997) * 100).toFixed(1)}%</span>}>
          <Bar value={minted} max={1997} />
        </Panel>
      )}

      <div className="grid-3">
        <Panel title="01 · Mint" className="step">
          <p>Connect, pick 1 to 6. The first ape in every wallet is free, the rest are $0.10 each in ETH.</p>
        </Panel>
        <Panel title="02 · Stake" className="step">
          <p>Lock your apes in the staking vault. They stay yours; unstake any time and they come straight back.</p>
        </Panel>
        <Panel title="03 · Farm" className="step">
          <p>23.76M $QAPE streams out to stakers, split equally per ape. {data.daily ? <>Right now: <b className="mono">{fmtToken(data.daily, 1)}</b> per ape per day.</> : 'Fewer apes staked, bigger share each.'}</p>
        </Panel>
      </div>

      <div className="strip" aria-hidden="true">
        {strip.map((id) => <Ape key={id} id={id} size={112} />)}
      </div>
    </>
  )
}
