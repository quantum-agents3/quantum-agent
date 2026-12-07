import { useCallback, useEffect, useRef, useState } from 'react'
import { addresses, client, deployed, ensureChain, injected, nftAbi, stakingAbi, tokenAbi } from './chain.js'

const ZERO = '0x0000000000000000000000000000000000000000'

/** Wallet connection through the browser's injected wallet. */
export function useWallet() {
  const [account, setAccount] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const eth = injected()
    if (!eth) return
    eth.request({ method: 'eth_accounts' }).then((a) => setAccount(a[0] || null)).catch(() => {})
    const onAcc = (a) => setAccount(a[0] || null)
    eth.on?.('accountsChanged', onAcc)
    return () => eth.removeListener?.('accountsChanged', onAcc)
  }, [])

  const connect = useCallback(async () => {
    setError('')
    const eth = injected()
    if (!eth) { setError('No wallet found. Install MetaMask or Rabby, or open this page in your wallet app.'); return }
    try {
      const a = await eth.request({ method: 'eth_requestAccounts' })
      await ensureChain()
      setAccount(a[0] || null)
    } catch (e) {
      setError(e?.code === 4001 ? 'Connection rejected.' : e?.message || 'Could not connect.')
    }
  }, [])

  const disconnect = useCallback(() => setAccount(null), [])
  return { account, connect, disconnect, error }
}

/** Live collection + user state, polled every 12s and refreshed on demand. */
export function useChainData(account) {
  const [data, setData] = useState({ loading: deployed })
  const busy = useRef(false)
  const again = useRef(false)

  const load = useCallback(async () => {
    if (!deployed) return
    // a load already running (e.g. from before the wallet connected): run again when it ends
    if (busy.current) { again.current = true; return }
    busy.current = true
    const who = account || ZERO
    const n = { address: addresses.nft, abi: nftAbi }
    const s = { address: addresses.staking, abi: stakingAbi }
    const safe = (p) => p.catch(() => null)
    try {
      // collection and wallet reads go out together: the public RPC is slow
      const userReads = account ? Promise.all([
        client.readContract({ ...n, functionName: 'mintedBy', args: [who] }),
        client.readContract({ ...n, functionName: 'tokensOfOwner', args: [who] }),
        client.readContract({ ...s, functionName: 'stakedOf', args: [who] }),
        client.readContract({ ...s, functionName: 'earned', args: [who] }),
        client.readContract({ address: addresses.token, abi: tokenAbi, functionName: 'balanceOf', args: [who] }),
        client.readContract({ ...n, functionName: 'isApprovedForAll', args: [who, addresses.staking] }),
        client.getBalance({ address: who }),
      ]) : Promise.resolve(null)
      const [minted, open, unit, totalStaked, daily, finish, rate, revealed, offset] = await Promise.all([
        client.readContract({ ...n, functionName: 'totalMinted' }),
        client.readContract({ ...n, functionName: 'mintOpen' }),
        safe(client.readContract({ ...n, functionName: 'unitPriceWei' })),
        client.readContract({ ...s, functionName: 'totalStaked' }),
        client.readContract({ ...s, functionName: 'dailyPerApe' }),
        client.readContract({ ...s, functionName: 'periodFinish' }),
        client.readContract({ ...s, functionName: 'rewardRate' }),
        client.readContract({ ...n, functionName: 'revealed' }),
        client.readContract({ ...n, functionName: 'revealOffset' }),
      ])
      let user = null
      const ur = await userReads
      if (ur) {
        const [mintedBy, owned, staked, earned, qape, approved, eth] = ur
        user = {
          mintedBy: Number(mintedBy),
          owned: owned.map(Number),
          staked: staked.map(Number).sort((a, b) => a - b),
          earned, qape, approved, eth,
        }
      }
      setData({
        loading: false,
        minted: Number(minted), open, unit, totalStaked: Number(totalStaked),
        daily, finish: Number(finish), rate, user, at: Date.now(),
        revealed, offset: Number(offset),
      })
    } catch (e) {
      setData((d) => ({ ...d, loading: false, error: e?.shortMessage || 'Could not reach the network.' }))
    } finally {
      busy.current = false
      if (again.current) { again.current = false; loadRef.current() }
    }
  }, [account])
  const loadRef = useRef(load)
  loadRef.current = load

  useEffect(() => {
    load()
    const t = setInterval(load, 12000)
    return () => clearInterval(t)
  }, [load])

  return [data, load]
}

/** Simple hash router: #/mint, #/stake ... */
export function useRoute() {
  const get = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'overview')
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const on = () => { setRoute(get()); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return route
}
