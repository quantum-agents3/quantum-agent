import { useEffect, useState } from 'react'
import { CHAIN_HEX, CHAIN_ID, addresses, chain, explorer, watchQape } from './chain.js'
import { Ape, fmt, fmtEth, fmtToken, short } from './ui.jsx'
import { Orbit } from './quantum.jsx'

/** Art number used as the wallet's avatar: the same address always gets the same ape. */
export const avatarId = (a) => Number(BigInt(a) % 1997n) + 1

const STEPS = ['Pick a wallet', 'Approve the connection', `Switch to ${chain.name}`]

/** Bloch sphere whose state vector spins while unobserved and snaps up once collapsed. */
function Qubit({ phase }) {
  return (
    <svg className={`qubit ${phase}`} viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="78" className="q-shell" />
      <ellipse cx="100" cy="100" rx="78" ry="24" className="q-eq" />
      <line x1="100" y1="16" x2="100" y2="184" className="q-axis" />
      <text x="100" y="12" className="q-ket">|1⟩</text>
      <text x="100" y="198" className="q-ket">|0⟩</text>
      <g className="q-vec">
        <line x1="100" y1="100" x2="100" y2="30" />
        <rect x="95" y="25" width="10" height="10" />
      </g>
      <rect x="96" y="96" width="8" height="8" className="q-core" />
    </svg>
  )
}

function Observer({ phase, step, account }) {
  const label = { idle: 'Superposed', connecting: 'Measuring', switching: 'Measuring', done: 'Collapsed' }[phase]
  return (
    <div className="wm-obs">
      <div className="wm-obs-top mono"><span>OBSERVER</span><span>{CHAIN_ID}</span></div>
      <div className="wm-visual">
        {account ? (
          <div className="wm-avatar">
            <span className="wm-avatar-ape"><Ape id={avatarId(account)} size={120} alt="" /><Orbit /></span>
          </div>
        ) : <Qubit phase={phase} />}
      </div>
      <div className="wm-state">
        <span className="mono">STATE</span>
        <b className={`mono ${phase}`}>|ψ⟩ {label}{phase === 'connecting' || phase === 'switching' ? <i className="dots" /> : null}</b>
      </div>
      <ol className="wm-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''}>
            <span className="mono">{i < step ? '✓' : String(i + 1).padStart(2, '0')}</span>{s}
          </li>
        ))}
      </ol>
    </div>
  )
}

function WalletIcon({ w }) {
  return w.info.icon
    ? <img className="wm-icon" src={w.info.icon} alt="" />
    : <span className="wm-icon wm-icon-blank mono">{w.info.name[0]}</span>
}

function ConnectView({ wallet }) {
  const busy = wallet.status !== 'idle'
  const [pickedId, setPickedId] = useState(null)
  const here = typeof location !== 'undefined' ? location.host + location.pathname : ''
  return (
    <div className="wm-body">
      <div className="wm-head">
        <div>
          <p className="eyebrow">Observe a wallet</p>
          <h3>Connect wallet</h3>
        </div>
        <button className="toast-x" onClick={wallet.close} aria-label="Close">×</button>
      </div>
      <p className="muted small">We move your wallet to {chain.name} for you. Connecting only shares your address: nothing is signed until you mint or stake.</p>

      {wallet.wallets.length > 0 ? (
        <div className="wm-list">
          {wallet.wallets.map((w) => {
            const id = w.info.rdns || w.info.uuid
            const mine = busy && pickedId === id
            return (
              <button key={id} className={`wm-opt${mine ? ' on' : ''}`} disabled={busy}
                onClick={() => { setPickedId(id); wallet.connectWith(w) }}>
                <WalletIcon w={w} />
                <span className="wm-name">{w.info.name}</span>
                <span className="wm-tag mono">{mine ? (wallet.status === 'switching' ? 'Switching…' : 'Approve in wallet…') : 'Detected'}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="wm-none">
          <b>No wallet in this browser</b>
          <p className="muted small">Install one, or open this page inside your wallet app.</p>
          <div className="wm-list">
            <a className="wm-opt" href={`https://metamask.app.link/dapp/${here}`} target="_blank" rel="noreferrer"><span className="wm-icon wm-icon-blank mono">M</span><span className="wm-name">Open in MetaMask app</span><span className="wm-tag mono">Mobile ↗</span></a>
            <a className="wm-opt" href={`https://go.cb-w.com/dapp?cb_url=${encodeURIComponent('https://' + here)}`} target="_blank" rel="noreferrer"><span className="wm-icon wm-icon-blank mono">C</span><span className="wm-name">Open in Coinbase Wallet</span><span className="wm-tag mono">Mobile ↗</span></a>
            <a className="wm-opt" href="https://rabby.io" target="_blank" rel="noreferrer"><span className="wm-icon wm-icon-blank mono">R</span><span className="wm-name">Install Rabby</span><span className="wm-tag mono">Desktop ↗</span></a>
            <a className="wm-opt" href="https://metamask.io/download/" target="_blank" rel="noreferrer"><span className="wm-icon wm-icon-blank mono">M</span><span className="wm-name">Install MetaMask</span><span className="wm-tag mono">Desktop ↗</span></a>
          </div>
        </div>
      )}
      {wallet.error && <p className="wm-err small">{wallet.error}</p>}
      <div className="wm-net mono"><span className="wc-dot" />{chain.name} · chain {CHAIN_ID}</div>
    </div>
  )
}

function AccountView({ wallet, data }) {
  const [copied, setCopied] = useState(false)
  const [added, setAdded] = useState('')
  const u = data.user
  const a = wallet.account
  const ethUsd = data.unit ? 0.1 / (Number(data.unit) / 1e18) : null
  const usd = u?.eth != null && ethUsd ? (Number(u.eth) / 1e18) * ethUsd : null

  const copy = async () => {
    try { await navigator.clipboard.writeText(a); setCopied(true); setTimeout(() => setCopied(false), 1400) } catch { /* blocked */ }
  }
  const addToken = async () => {
    try { await watchQape(); setAdded('Sent to your wallet') } catch (e) { setAdded(e?.code === 4001 ? 'Cancelled' : 'Your wallet does not support this') }
  }

  return (
    <div className="wm-body">
      <div className="wm-head">
        <div>
          <p className="eyebrow">Collapsed · {wallet.wallet?.info.name || 'Wallet'}</p>
          <h3 className="mono wm-addr">{short(a)}</h3>
        </div>
        <button className="toast-x" onClick={wallet.close} aria-label="Close">×</button>
      </div>

      <div className="wm-row-btns">
        <button className="btn btn-sm btn-ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy address'}</button>
        {explorer && <a className="btn btn-sm btn-ghost" href={`${explorer}/address/${a}`} target="_blank" rel="noreferrer">Explorer ↗</a>}
      </div>

      {wallet.wrongChain ? (
        <div className="wm-wrong">
          <div><b>Wrong network</b><span className="small">Your wallet is on chain {parseInt(wallet.chainId, 16)}. Apes live on {chain.name}.</span></div>
          <button className="btn btn-sm" disabled={wallet.status !== 'idle'} onClick={wallet.switchChain}>{wallet.status === 'switching' ? 'Switching…' : 'Switch'}</button>
        </div>
      ) : (
        <div className="wm-net mono"><span className="wc-dot" />{chain.name} · chain {CHAIN_ID}</div>
      )}

      <div className="wm-hold">
        <div className="wm-cell wm-eth">
          <span>ETH balance</span>
          <b className="mono">{u ? fmtEth(u.eth) : '—'}</b>
          <small className="mono">{usd != null ? `≈ $${usd.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : ' '}</small>
        </div>
        <div className="wm-cell"><span>$QAPE</span><b className="mono">{u ? fmtToken(u.qape, 2) : '—'}</b></div>
        <div className="wm-cell"><span>Apes</span><b className="mono">{u ? fmt(u.owned.length + u.staked.length) : '—'}</b><small>{u ? `${u.owned.length} held · ${u.staked.length} staked` : ' '}</small></div>
        <div className="wm-cell"><span>Unclaimed</span><b className="mono">{u ? fmtToken(u.earned, 2) : '—'}</b><small>$QAPE</small></div>
      </div>

      <div className="wm-actions">
        {addresses && <button className="link" onClick={addToken}>+ Add $QAPE to wallet</button>}
        {added && <span className="muted small">{added}</span>}
        {explorer && addresses && <a className="link" href={`${explorer}/token/${addresses.token}`} target="_blank" rel="noreferrer">$QAPE contract ↗</a>}
      </div>
      {wallet.error && <p className="wm-err small">{wallet.error}</p>}
      <button className="btn btn-block wm-disc" onClick={() => { wallet.disconnect(); wallet.close() }}>Disconnect</button>
    </div>
  )
}

export default function WalletModal({ wallet, data }) {
  useEffect(() => {
    if (!wallet.open) return
    const k = (e) => e.key === 'Escape' && wallet.close()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [wallet.open, wallet.close])

  if (!wallet.open) return null
  const a = wallet.account
  const onChain = a && wallet.chainId?.toLowerCase() === CHAIN_HEX
  const phase = wallet.status !== 'idle' ? wallet.status : a ? 'done' : 'idle'
  const step = !a ? (wallet.status === 'connecting' ? 1 : 0) : onChain ? 3 : 2

  return (
    <div className="modal" onClick={wallet.close} role="dialog" aria-modal="true" aria-label="Wallet">
      <div className="wm" onClick={(e) => e.stopPropagation()}>
        <Observer phase={phase} step={step} account={a} />
        {a ? <AccountView wallet={wallet} data={data} /> : <ConnectView wallet={wallet} />}
      </div>
    </div>
  )
}
