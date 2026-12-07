import { useState } from 'react'
import { addresses, deployed, nftAbi } from '../chain.js'
import { Ape, Bar, Panel, fmt, fmtEth } from '../ui.jsx'

const MAX = 6

export default function Mint({ data, wallet, send }) {
  const mintedBy = data.user?.mintedBy ?? 0
  const left = Math.max(0, MAX - mintedBy)
  const supplyLeft = 1997 - (data.minted ?? 0)
  const cap = Math.max(0, Math.min(left, supplyLeft))
  const [qty, setQty] = useState(1)
  const [measuring, setMeasuring] = useState(false)
  const q = Math.min(Math.max(qty, cap ? 1 : 0), cap || 1)

  const freeLeft = mintedBy >= 1 ? 0 : 1
  const free = Math.min(freeLeft, q)
  const paid = q - free
  const unit = data.unit ?? null
  const total = unit != null ? unit * BigInt(paid) : null

  const soldOut = deployed && supplyLeft <= 0
  let disabled = !deployed || !data.open || soldOut || (wallet.account && cap === 0) || (paid > 0 && unit == null)
  let label = 'Mint'
  if (!deployed) label = 'Launching soon'
  else if (soldOut) label = 'Sold out'
  else if (!data.open) label = 'Mint not open yet'
  else if (!wallet.account) { label = 'Connect wallet'; disabled = false }
  else if (cap === 0) label = 'Wallet limit reached'
  else label = total === 0n ? `Mint ${q} free` : `Mint ${q} · ${fmtEth(total)} ETH`

  const onMint = async () => {
    if (!wallet.account) return wallet.connect()
    // pay 2% over the quote: the oracle can tick between quote and inclusion; excess is refunded on-chain
    const value = total ? (total * 102n) / 100n : 0n
    setMeasuring(true)
    const ok = await send(`Mint ${q} ape${q > 1 ? 's' : ''}`, {
      address: addresses.nft, abi: nftAbi, functionName: 'mint', args: [BigInt(q)], value,
    }, `Collapsed: ${q} ape${q > 1 ? 's' : ''} minted`)
    setMeasuring(false)
    if (ok) setQty(1)
  }

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">02 · Mint</p>
        <h2>Measure a Quantum Ape</h2>
        <p className="muted">Until reveal, your ape stays in superposition: every one of the 1,997 outcomes is possible. Minting is the measurement.</p>
      </header>

      <div className="mint">
        <div className="mint-art">
          <Ape id={0} className="mint-ape" alt="Unrevealed ape" />
          <div className="mint-art-foot">
            <span>Unrevealed until mint-out</span>
            <span className="mono">{deployed ? `${fmt(data.minted ?? 0)} / 1,997` : '0 / 1,997'}</span>
          </div>
          <Bar value={data.minted ?? 0} max={1997} />
        </div>

        <Panel title="Order ticket" right={<span className={`pill ${data.open ? 'pill-live' : ''}`}>{data.open ? 'Live' : deployed ? 'Closed' : 'Soon'}</span>}>
          <div className="qty">
            <span className="qty-label">Quantity</span>
            <div className="stepper">
              <button onClick={() => setQty(Math.max(1, q - 1))} disabled={q <= 1} aria-label="Less">−</button>
              <output className="mono">{q}</output>
              <button onClick={() => setQty(Math.min(cap || MAX, q + 1))} disabled={q >= (cap || MAX)} aria-label="More">+</button>
            </div>
            <div className="chips">
              {[1, 3, 6].map((n) => (
                <button key={n} className={`chip${q === n ? ' on' : ''}`} disabled={n > (cap || MAX)} onClick={() => setQty(n)}>{n === 6 ? 'Max' : n}</button>
              ))}
            </div>
          </div>

          <table className="ticket">
            <tbody>
              <tr><td>Free mint</td><td className="mono">{free} × 0 ETH</td><td className="mono">0</td></tr>
              <tr><td>Paid mint</td><td className="mono">{paid} × {unit != null ? fmtEth(unit) : '$0.10'}</td><td className="mono">{total != null ? fmtEth(total) : '—'}</td></tr>
              <tr className="total"><td>Total</td><td className="mono muted">≈ ${(paid * 0.1).toFixed(2)}</td><td className="mono">{total != null ? `${fmtEth(total)} ETH` : '—'}</td></tr>
            </tbody>
          </table>

          <button className={`btn btn-lg btn-block${measuring ? ' btn-measuring' : ''}`} onClick={onMint} disabled={disabled || measuring}>
            {measuring ? <>Measuring |ψ⟩<span className="dots" /></> : label}
          </button>

          <dl className="facts">
            <div><dt>Your mints</dt><dd className="mono">{wallet.account ? `${mintedBy} / ${MAX}` : '—'}</dd></div>
            <div><dt>Free left</dt><dd className="mono">{wallet.account ? freeLeft : 1}</dd></div>
            <div><dt>Price source</dt><dd>Chainlink ETH/USD</dd></div>
            <div><dt>Gas</dt><dd>Paid in ETH</dd></div>
          </dl>
          <p className="small muted">You send 2% over the quote to cover oracle ticks. Anything unused is refunded in the same transaction.</p>
        </Panel>
      </div>
    </>
  )
}
