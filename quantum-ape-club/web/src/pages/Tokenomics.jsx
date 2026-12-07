import { addresses, deployed, explorer } from '../chain.js'
import { Bar, Panel, Stat, fmtToken, short } from '../ui.jsx'

const ROWS = [
  { label: 'Staking rewards', pct: 36, amount: 23_760_000, tone: 'k', note: 'Streams to staked apes, split equally per ape' },
  { label: 'Liquidity', pct: 4, amount: 2_640_000, tone: 'g', note: 'Paired with ETH for the $QAPE market' },
  { label: 'Community rewards', pct: 60, amount: 39_600_000, tone: 'l', note: 'Quests, events, partnerships, holders' },
]

export default function Tokenomics({ data }) {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">05 · $QAPE</p>
        <h2>Tokenomics</h2>
        <p className="muted">Fixed supply. Minted once at launch. No mint function, no way to print more.</p>
      </header>

      <div className="stats">
        <Stat big label="Total supply" value="66M" sub="66,000,000 $QAPE" />
        <Stat big label="Staking pool" value="36%" sub="23.76M $QAPE" />
        <Stat big label="Liquidity" value="4%" sub="2.64M $QAPE" />
        <Stat big label="Community" value="60%" sub="39.6M $QAPE" />
      </div>

      <Panel title="Allocation">
        <Bar segments={ROWS} />
        <table className="alloc">
          <thead><tr><th>Bucket</th><th>Share</th><th>$QAPE</th><th className="hide-sm">Use</th></tr></thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <td><span className={`sw ${r.tone}`} />{r.label}</td>
                <td className="mono">{r.pct}%</td>
                <td className="mono">{r.amount.toLocaleString('en-US')}</td>
                <td className="muted hide-sm">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div className="grid-2">
        <Panel title="How farming pays">
          <p>The staking pool streams out at a fixed rate over the reward period. Every second, that slice is split equally between all staked apes.</p>
          <p className="formula mono">your share / sec = rate × your apes ÷ all staked apes</p>
          <p>{data.daily ? <>Today one staked ape earns <b className="mono">{fmtToken(data.daily, 1)} $QAPE</b> a day.</> : 'Early stakers split the stream between fewer apes, so each earns more.'}</p>
        </Panel>
        <Panel title="Contracts">
          {deployed ? (
            <dl className="facts">
              {[['Apes (ERC-721)', addresses.nft], ['Staking vault', addresses.staking], ['$QAPE (ERC-20)', addresses.token]].map(([k, a]) => (
                <div key={k}><dt>{k}</dt><dd className="mono">{explorer ? <a href={`${explorer}/address/${a}`} target="_blank" rel="noreferrer">{short(a)} ↗</a> : short(a)}</dd></div>
              ))}
            </dl>
          ) : <p className="muted">Addresses appear here at launch.</p>}
        </Panel>
      </div>
    </>
  )
}
