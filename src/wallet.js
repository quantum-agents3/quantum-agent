// Wallet ownership check: sign a free message in a browser wallet (MetaMask etc.).

const REF = /^[a-hjkmnp-z2-9]{8}$/
const toHex = s => '0x' + Array.from(new TextEncoder().encode(s), b => b.toString(16).padStart(2, '0')).join('')
export const short = w => (w ? `${w.slice(0, 6)}…${w.slice(-4)}` : '')
export const hasWallet = () => typeof window !== 'undefined' && Boolean(window.ethereum?.request)

// Opens this site inside the MetaMask mobile app's browser, carrying the invite code.
export const metamaskLink = ref =>
  `https://metamask.app.link/dapp/${location.host}${location.pathname}?wallet=${ref}#join`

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

// Returns { ok, verified } or { ok: false, error }.
export async function verifyWallet(ref) {
  if (!hasWallet()) return { ok: false, error: 'No browser wallet found.' }
  const st = await walletStatus(ref)
  if (!st.ok) return st
  if (st.verified) return { ok: true, verified: true, already: true }
  try {
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
    const account = accounts.find(a => a.toLowerCase() === st.wallet) || accounts[0]
    if (!account) return { ok: false, error: 'No account is connected in your wallet.' }
    if (account.toLowerCase() !== st.wallet) {
      return { ok: false, error: `Your wallet is on ${short(account)}. Switch to ${short(st.wallet)}, the wallet you joined with, and try again.` }
    }
    const signature = await window.ethereum.request({ method: 'personal_sign', params: [toHex(st.message), account] })
    const res = await fetch('/api/wallet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, signature }) })
    const d = await res.json().catch(() => ({}))
    return res.ok && d.ok ? d : { ok: false, error: d.error || 'Could not verify. Please try again.' }
  } catch (e) {
    if (e?.code === 4001) return { ok: false, error: 'You cancelled the request in your wallet.' }
    if (e?.code === -32002) return { ok: false, error: 'Your wallet already has a request open. Check the wallet window.' }
    return { ok: false, error: e?.message ? `Wallet error: ${e.message}` : 'Could not verify. Please try again.' }
  }
}
