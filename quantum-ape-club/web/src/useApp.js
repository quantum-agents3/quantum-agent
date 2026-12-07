import { useCallback, useEffect, useRef, useState } from 'react'
import { getAddress } from 'viem'
import { CHAIN_HEX, addresses, chain, client, deployed, discoverWallets, ensureChain, nftAbi, setActiveProvider, stakingAbi, tokenAbi } from './chain.js'

const ZERO = '0x0000000000000000000000000000000000000000'

const KEY = 'qac.wallet'
const remembered = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const remember = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* private mode */ } }

/**
 * Wallet connection. Finds wallets (EIP-6963), connects the one picked, keeps it on our
 * chain, and remembers it so a reload reconnects silently. Disconnect forgets it.
 */
export function useWallet() {
  const [wallets, setWallets] = useState([])
  const [picked, setPicked] = useState(null) // { info, provider }
  const [account, setAccount] = useState(null)
  const [chainId, setChainId] = useState(null)
  const [status, setStatus] = useState('idle') // idle | connecting | switching
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => discoverWallets(setWallets), [])

  // silent reconnect to the wallet used last time (never after a disconnect)
  const tried = useRef(false)
  useEffect(() => {
    const id = remembered()
    if (tried.current || !id || !wallets.length) return
    const w = wallets.find((x) => (x.info.rdns || x.info.uuid) === id)
    if (!w) return
    tried.current = true
    w.provider.request({ method: 'eth_accounts' }).then(async (a) => {
      if (!a?.[0]) return
      setActiveProvider(w.provider)
      setPicked(w)
      setAccount(getAddress(a[0]))
      setChainId(await w.provider.request({ method: 'eth_chainId' }).catch(() => null))
    }).catch(() => {})
  }, [wallets])

  // follow account and network changes inside the wallet
  useEffect(() => {
    const eth = picked?.provider
    if (!eth?.on) return
    const onAcc = (a) => {
      if (a?.[0]) setAccount(getAddress(a[0]))
      else { setAccount(null); setPicked(null); remember(null) }
    }
    const onChain = (c) => setChainId(typeof c === 'number' ? '0x' + c.toString(16) : String(c).toLowerCase())
    eth.on('accountsChanged', onAcc)
    eth.on('chainChanged', onChain)
    return () => { eth.removeListener?.('accountsChanged', onAcc); eth.removeListener?.('chainChanged', onChain) }
  }, [picked])

  const switchChain = useCallback(async () => {
    const eth = picked?.provider
    if (!eth) return false
    setStatus('switching'); setError('')
    try {
      await ensureChain(eth)
      setChainId(await eth.request({ method: 'eth_chainId' }))
      return true
    } catch (e) {
      setError(e?.code === 4001 ? `Switch to ${chain.name} in your wallet to continue.` : e?.message || 'Could not switch network.')
      return false
    } finally { setStatus('idle') }
  }, [picked])

  const connectWith = useCallback(async (w) => {
    setError(''); setStatus('connecting')
    try {
      const a = await w.provider.request({ method: 'eth_requestAccounts' })
      if (!a?.[0]) throw new Error('No account returned.')
      setActiveProvider(w.provider)
      setPicked(w)
      setAccount(getAddress(a[0]))
      remember(w.info.rdns || w.info.uuid)
      setStatus('switching')
      try { await ensureChain(w.provider) } catch (e) {
        setError(e?.code === 4001 ? `Connected. Switch to ${chain.name} to mint and stake.` : e?.message || 'Could not switch network.')
      }
      setChainId(await w.provider.request({ method: 'eth_chainId' }).catch(() => null))
    } catch (e) {
      setError(e?.code === 4001 ? 'Connection rejected in the wallet.' : e?.code === -32002 ? 'Your wallet already has a request open. Check the wallet window.' : e?.message || 'Could not connect.')
    } finally { setStatus('idle') }
  }, [])

  const disconnect = useCallback(async () => {
    const eth = picked?.provider
    remember(null)
    setAccount(null); setPicked(null); setChainId(null); setActiveProvider(null); setError('')
    // wallets that support it drop the site's permission too, so the next connect asks again
    try { await eth?.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] }) } catch { /* not supported */ }
  }, [picked])

  return {
    wallets, wallet: picked, account, chainId, status, error, open,
    wrongChain: Boolean(account && chainId && chainId.toLowerCase() !== CHAIN_HEX),
    connect: () => { setError(''); setOpen(true) },
    close: () => setOpen(false),
    connectWith, switchChain, disconnect,
  }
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
        client.readContract({ ...n, functionName: 'freeClaimed', args: [who] }).catch(() => false),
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
        const [mintedBy, freeClaimed, owned, staked, earned, qape, approved, eth] = ur
        user = {
          mintedBy: Number(mintedBy),
          freeClaimed,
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
