import { useEffect, useState } from 'react'
import { formatEther } from 'viem'
import { addresses, deployed, nftAbi, stakingAbi } from '../chain.js'
import { Panel, Stat, TokenApe, fmt, fmtToken } from '../ui.jsx'

// Earned $QAPE ticking up between polls.
function useLiveEarned(data) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [])
  const u = data.user
  if (!u || !data.totalStaked || !data.rate || u.staked.length === 0) return u?.earned ?? null
  if (data.finish && Date.now() / 1000 > data.finish) return u.earned
  const perSec = Number(formatEther(data.rate)) * (u.staked.length / data.totalStaked)
  return Number(formatEther(u.earned)) + perSec * ((now - data.at) / 1000)
}

function Picker({ ids, selected, toggle, empty, data }) {
  if (!ids.length) return <p className="empty">{empty}</p>
  return (
    <div className="picker">
      {ids.map((id) => (
        <button key={id} className={`pick${selected.has(id) ? ' on' : ''}`} onClick={() => toggle(id)} aria-pressed={selected.has(id)}>
          <TokenApe id={id} data={data} />
          <span className="mono">#{id}</span>
        </button>
      ))}
    </div>
  )
}

export default function Stake({ data, wallet, send, go }) {
  const u = data.user
  const [inWallet, setInWallet] = useState(new Set())
  const [inVault, setInVault] = useState(new Set())
  const live = useLiveEarned(data)

  const tog = (set) => (id) => set((s) => {
    const n = new Set(s)
    n.has(id) ? n.delete(id) : n.add(id)
    return n
  })

  // drop selections that no longer apply after a refresh
  useEffect(() => {
    if (!u) return
    setInWallet((s) => new Set([...s].filter((id) => u.owned.includes(id))))
    setInVault((s) => new Set([...s].filter((id) => u.staked.includes(id))))
  }, [u])

  const started = data.finish > 0
  const ended = started && Date.now() / 1000 > data.finish
  const myDaily = data.daily && u ? data.daily * BigInt(u.staked.length) : null

  const stake = async () => {
    const ids = [...inWallet].map(BigInt)
    if (!u.approved) {
      const ok = await send('Approve staking vault', {
        address: addresses.nft, abi: nftAbi, functionName: 'setApprovalForAll', args: [addresses.staking, true],
      })
      if (!ok) return
    }
    if (await send(`Stake ${ids.length} ape${ids.length > 1 ? 's' : ''}`, { address: addresses.staking, abi: stakingAbi, functionName: 'stake', args: [ids] })) setInWallet(new Set())
  }
  const unstake = async () => {
    const ids = [...inVault].map(BigInt)
    if (await send(`Unstake ${ids.length} ape${ids.length > 1 ? 's' : ''}`, { address: addresses.staking, abi: stakingAbi, functionName: 'unstake', args: [ids] })) setInVault(new Set())
  }
  const claim = () => send('Claim $QAPE', { address: addresses.staking, abi: stakingAbi, functionName: 'claim' })

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">03 · Entangle & Farm</p>
        <h2>Entangle your apes</h2>
        <p className="muted">Staking entangles your ape with the vault: it stays yours, and $QAPE flows to it every second until you unstake.</p>
      </header>

      {!deployed && <div className="notice">Staking opens after launch. The vault streams 23,760,000 $QAPE to stakers.</div>}
      {deployed && !started && <div className="notice">Apes can be staked now. The $QAPE stream starts soon and everything staked earns from that moment.</div>}
      {ended && <div className="notice">The reward stream has ended. You can still claim and unstake.</div>}

      <div className="stats">
        <Stat big label="Earned $QAPE" value={<span className="mono">{live == null ? '—' : typeof live === 'number' ? fmt(live, 4) : fmtToken(live, 4)}</span>} sub="Live, claim any time" />
        <Stat big label="Wallet $QAPE" value={<span className="mono">{fmtToken(u?.qape, 0)}</span>} sub="Claimed balance" />
        <Stat big label="Staked apes" value={<span className="mono">{u ? u.staked.length : '—'}</span>} sub={`of ${fmt(data.totalStaked ?? 0)} total`} />
        <Stat big label="Your $QAPE / day" value={<span className="mono">{myDaily != null ? fmtToken(myDaily, 1) : '—'}</span>} sub={data.daily ? `${fmtToken(data.daily, 1)} per ape` : 'Split per staked ape'} />
      </div>

      {wallet.account && !u && deployed ? (
        <Panel title="Reading your apes…"><p className="muted">Fetching your wallet from the chain.</p></Panel>
      ) : !wallet.account ? (
        <Panel title="Connect to see your apes">
          <p>Connect the wallet that holds your apes to stake them.</p>
          <button className="btn" onClick={wallet.connect}>Connect wallet</button>
        </Panel>
      ) : (
        <>
          <div className="claimbar">
            <div>
              <span className="muted small">Ready to claim</span>
              <b className="mono xl">{live == null ? '—' : typeof live === 'number' ? fmt(live, 4) : fmtToken(live, 4)} <small>$QAPE</small></b>
            </div>
            <button className="btn btn-lg" onClick={claim} disabled={!u || (u.earned === 0n && !u.staked.length)}>Claim</button>
          </div>

          <div className="grid-2">
            <Panel
              title={`In wallet · ${u?.owned.length ?? 0}`}
              right={<div className="row-gap">
                {u?.owned.length > 0 && <button className="link" onClick={() => setInWallet(new Set(u.owned))}>Select all</button>}
                <button className="btn btn-sm" disabled={!inWallet.size} onClick={stake}>{u && !u.approved && inWallet.size ? 'Approve & stake' : 'Stake'} {inWallet.size || ''}</button>
              </div>}
            >
              <Picker data={data} ids={u?.owned ?? []} selected={inWallet} toggle={tog(setInWallet)}
                empty={<>No apes in this wallet. <button className="link" onClick={() => go('mint')}>Mint one free →</button></>} />
            </Panel>
            <Panel
              title={`Staked · ${u?.staked.length ?? 0}`}
              right={<div className="row-gap">
                {u?.staked.length > 0 && <button className="link" onClick={() => setInVault(new Set(u.staked))}>Select all</button>}
                <button className="btn btn-sm btn-ghost" disabled={!inVault.size} onClick={unstake}>Unstake {inVault.size || ''}</button>
              </div>}
            >
              <Picker data={data} ids={u?.staked ?? []} selected={inVault} toggle={tog(setInVault)} empty="Nothing staked yet. Pick apes on the left." />
            </Panel>
          </div>
          <p className="small muted">Unstaking also claims your $QAPE. Staked apes sit in the vault contract and only the wallet that staked them can take them out.</p>
        </>
      )}
    </>
  )
}
