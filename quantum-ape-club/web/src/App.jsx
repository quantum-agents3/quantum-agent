import { useCallback, useState } from 'react'
import { CHAIN_ID, chain, client, deployed, ensureChain, errorText, explorer, opensea, walletClient, xUrl } from './chain.js'
import { Ape, OpenSeaLink, Toast, XLogo, fmt, fmtEth, fmtToken, short } from './ui.jsx'
import { Orbit, QNum } from './quantum.jsx'
import { useChainData, useRoute, useWallet } from './useApp.js'
import Overview from './pages/Overview.jsx'
import Mint from './pages/Mint.jsx'
import Stake from './pages/Stake.jsx'
import Gallery from './pages/Gallery.jsx'
import Tokenomics from './pages/Tokenomics.jsx'
import Faq from './pages/Faq.jsx'
import WalletModal from './WalletModal.jsx'

const NAV = [
  ['overview', 'Overview', '01'],
  ['mint', 'Mint', '02'],
  ['stake', 'Entangle & Farm', '03'],
  ['gallery', 'Gallery', '04'],
  ['tokenomics', '$QAPE', '05'],
  ['faq', 'FAQ', '06'],
]
const PAGES = { overview: Overview, mint: Mint, stake: Stake, gallery: Gallery, tokenomics: Tokenomics, faq: Faq }

export default function App() {
  const route = useRoute()
  const wallet = useWallet()
  const [data, reload] = useChainData(wallet.account)
  const [toast, setToast] = useState(null)
  const [menu, setMenu] = useState(false)

  // Send a contract write: simulate (readable errors), sign, wait, refresh.
  const send = useCallback(async (title, req, doneTitle) => {
    if (!wallet.account) { wallet.connect(); return false }
    setToast({ kind: 'pending', title, body: 'Confirm in your wallet…' })
    try {
      await ensureChain()
      const { request } = await client.simulateContract({ account: wallet.account, ...req })
      const hash = await walletClient(wallet.account).writeContract(request)
      setToast({ kind: 'pending', title, body: 'Waiting for confirmation…' })
      const r = await client.waitForTransactionReceipt({ hash })
      if (r.status !== 'success') throw new Error('Transaction reverted.')
      setToast({ kind: 'ok', title: doneTitle || `${title}: done`, body: explorer ? <a href={`${explorer}/tx/${hash}`} target="_blank" rel="noreferrer">View transaction ↗</a> : null })
      reload()
      return true
    } catch (e) {
      setToast({ kind: 'err', title: `${title} failed`, body: errorText(e) })
      return false
    }
  }, [wallet, reload])

  const Page = PAGES[route] || Overview
  const ctx = { data, wallet, send, reload, go: (r) => { location.hash = `/${r}` } }

  return (
    <div className={`shell${menu ? ' menu-open' : ''}`}>
      <aside className="side">
        <a className="brand" href="#/overview" onClick={() => setMenu(false)}>
          <span className="brand-mark"><Ape id={777} size={44} className="brand-ape" alt="" /><Orbit /></span>
          <span>Quantum<br />Ape Club</span>
        </a>
        <button className="burger" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
          <span /><span /><span />
        </button>

        <nav className="nav">
          {NAV.map(([id, label, n]) => (
            <a key={id} href={`#/${id}`} className={route === id ? 'on' : ''} onClick={() => setMenu(false)}>
              <span className="nav-n">{n}</span>{label}
              {id === 'mint' && data.open && <span className="live">Live</span>}
            </a>
          ))}
        </nav>

        <div className="side-foot">
          <div className="socials">
            <OpenSeaLink href={opensea} className="os-side">OpenSea</OpenSeaLink>
            <a className="x-side" href={xUrl} target="_blank" rel="noreferrer" aria-label="Quantum Ape Club on X" title="Follow on X"><XLogo size={18} /></a>
          </div>
          <div className="netcard">
            <div className="row"><span>Network</span><b>{chain.name}</b></div>
            <div className="row"><span>Chain ID</span><b className="mono">{CHAIN_ID}</b></div>
            <div className="row"><span>Status</span><b className={deployed ? 'up' : ''}>{deployed ? (data.error ? 'RPC error' : 'Connected') : 'Pre-launch'}</b></div>
          </div>
          {wallet.account ? (
            <div className={`walletcard${wallet.wrongChain ? ' wrong' : ''}`}>
              <button className="wc-top" onClick={wallet.connect} aria-label="Open wallet">
                <span className="wc-dot" />
                <span className="mono">{short(wallet.account)}</span>
                <span className="wc-more mono">{wallet.wrongChain ? 'Wrong network' : 'Manage ›'}</span>
              </button>
              <div className="wc-grid">
                <div><span>ETH</span><b className="mono">{fmtEth(data.user?.eth)}</b></div>
                <div><span>$QAPE</span><b className="mono">{fmtToken(data.user?.qape, 0)}</b></div>
                <div><span>Apes</span><b className="mono">{data.user ? data.user.owned.length + data.user.staked.length : '—'}</b></div>
              </div>
              <div className="wc-foot">
                {explorer && <a href={`${explorer}/address/${wallet.account}`} target="_blank" rel="noreferrer">Explorer ↗</a>}
                <button className="link" onClick={wallet.disconnect}>Disconnect</button>
              </div>
            </div>
          ) : (
            <button className="btn btn-block" onClick={wallet.connect}>Connect wallet</button>
          )}
        </div>
      </aside>

      <main className="main">
        <Ticker data={data} />
        {wallet.wrongChain && (
          <div className="netbar">
            <span><b>Wrong network.</b> Your wallet is on chain {parseInt(wallet.chainId, 16)}; Quantum Apes live on {chain.name}.</span>
            <button className="btn btn-sm" disabled={wallet.status !== 'idle'} onClick={wallet.switchChain}>{wallet.status === 'switching' ? 'Switching…' : `Switch to ${chain.name}`}</button>
          </div>
        )}
        <div className="page" key={route}>
          <Page {...ctx} />
        </div>
        <footer className="foot">
          <span>© {new Date().getFullYear()} Quantum Ape Club</span>
          <span className="foot-r">
            <a className="x-foot" href={xUrl} target="_blank" rel="noreferrer"><XLogo size={12} /> @hiroku1122</a>
            {opensea && <a href={opensea} target="_blank" rel="noreferrer">OpenSea ↗</a>}
            <span>1997 apes · Robinhood Chain · Not financial advice</span>
          </span>
        </footer>
      </main>
      <WalletModal wallet={wallet} data={data} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}

function Ticker({ data }) {
  const items = [
    ['QAC', deployed ? `${fmt(data.minted ?? 0)} / 1,997` : '1,997 supply'],
    ['MINT', data.unit ? `${fmtEth(data.unit)} ETH` : '$0.10'],
    ['FREE', '1 / wallet'],
    ['STATES', '4 quantum'],
    ['STAKED', deployed ? fmt(data.totalStaked ?? 0) : '—'],
    ['$QAPE/DAY/APE', data.daily ? fmtToken(data.daily, 1) : '—'],
    ['SUPPLY', '66M $QAPE'],
  ]
  return (
    <div className="ticker" aria-label="Collection stats">
      {items.map(([k, v]) => (
        <div key={k} className="tick"><span>{k}</span><b><QNum>{v}</QNum></b></div>
      ))}
    </div>
  )
}
