// Wallet ownership check: sign a free message in a browser wallet.
// EVM: MetaMask and other injected wallets. Solana: Phantom, Solflare and others.
import { chainOf } from '../api/_chains.js'

const REF = /^[a-hjkmnp-z2-9]{8}$/
const enc = new TextEncoder()
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
export const short = w => (w ? `${w.slice(0, 6)}…${w.slice(-4)}` : '')

const evmProvider = () => (window.ethereum?.request ? window.ethereum : null)
const solProvider = () => {
  const p = window.phantom?.solana || window.solflare || window.solana
  return p?.signMessage ? p : null
}

// Whether this browser can sign for the given wallet (or for any wallet when unknown).
export function hasWallet(wallet) {
  if (typeof window === 'undefined') return false
  const c = chainOf(wallet)
  if (c === 'evm') return Boolean(evmProvider())
  if (c === 'solana') return Boolean(solProvider())
  return Boolean(evmProvider() || solProvider())
}

// Links that open this site inside a wallet app's browser, carrying the invite code.
export function walletAppLinks(ref, wallet) {
  const page = `${location.origin}${location.pathname}?wallet=${ref}#join`
  const c = chainOf(wallet)
  const links = []
  if (c !== 'solana') links.push(['MetaMask', `https://metamask.app.link/dapp/${location.host}${location.pathname}?wallet=${ref}#join`])
  if (c !== 'evm') {
    links.push(['Phantom', `https://phantom.app/ul/browse/${encodeURIComponent(page)}?ref=${encodeURIComponent(location.origin)}`])
    links.push(['Solflare', `https://solflare.com/ul/v1/browse/${encodeURIComponent(page)}?ref=${encodeURIComponent(location.origin)}`])
  }
  return links
}

// ?wallet=code: someone opened the site in a wallet app to verify. Read once, removed from the URL.
export function readWalletParam() {
  try {
    const u = new URL(location.href)
    const v = u.searchParams.get('wallet')?.toLowerCase()
    if (!v) return null
    u.searchParams.delete('wallet')
    history.replaceState(null, '', u.pathname + u.search + u.hash)
    return REF.test(v) ? v : null
  } catch { return null }
}

export async function walletStatus(ref) {
  try {
    const res = await fetch(`/api/wallet?ref=${ref}`, { cache: 'no-store' })
    const d = await res.json().catch(() => ({}))
    return res.ok && d.ok ? d : { ok: false, error: d.error || 'Could not load your wallet.' }
  } catch {
    return { ok: false, error: 'Network error. Please try again.' }
  }
}

const switchMsg = (have, want) => `Your wallet is on ${short(have)}. Switch to ${short(want)}, the wallet you joined with, and try again.`

async function signEvm(st) {
  const eth = evmProvider()
  if (!eth) return { error: 'No EVM wallet found in this browser. Try MetaMask.' }
  const accounts = await eth.request({ method: 'eth_requestAccounts' })
  const account = accounts.find(a => a.toLowerCase() === st.wallet) || accounts[0]
  if (!account) return { error: 'No account is connected in your wallet.' }
  if (account.toLowerCase() !== st.wallet) return { error: switchMsg(account, st.wallet) }
  return { signature: await eth.request({ method: 'personal_sign', params: ['0x' + hex(enc.encode(st.message)), account] }) }
}

async function signSolana(st) {
  const sol = solProvider()
  if (!sol) return { error: 'No Solana wallet found in this browser. Try Phantom or Solflare.' }
  const res = await sol.connect()
  const account = (res?.publicKey || sol.publicKey)?.toString()
  if (!account) return { error: 'No account is connected in your wallet.' }
  if (account !== st.wallet) return { error: switchMsg(account, st.wallet) }
  const signed = await sol.signMessage(enc.encode(st.message), 'utf8')
  const sig = signed?.signature || signed // Phantom returns { signature }, Solflare the bytes
  return { signature: hex(Uint8Array.from(sig)) }
}

// Returns { ok, verified, xp, credit } or { ok: false, error }.
export async function verifyWallet(ref) {
  const st = await walletStatus(ref)
  if (!st.ok) return st
  if (st.verified) return { ok: true, verified: true, already: true }
  try {
    const r = chainOf(st.wallet) === 'solana' ? await signSolana(st) : await signEvm(st)
    if (r.error) return { ok: false, error: r.error }
    const res = await fetch('/api/wallet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, signature: r.signature }) })
    const d = await res.json().catch(() => ({}))
    return res.ok && d.ok ? d : { ok: false, error: d.error || 'Could not verify. Please try again.' }
  } catch (e) {
    if (e?.code === 4001 || /reject|cancel|denied/i.test(e?.message || '')) return { ok: false, error: 'You cancelled the request in your wallet.' }
    if (e?.code === -32002) return { ok: false, error: 'Your wallet already has a request open. Check the wallet window.' }
    return { ok: false, error: e?.message ? `Wallet error: ${e.message}` : 'Could not verify. Please try again.' }
  }
}
