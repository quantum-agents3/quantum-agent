// Wallet address formats we accept: EVM (0x + 40 hex) and Solana (base58 public key).
// Plain JavaScript with no Node imports, so the browser bundle uses it too.

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const EVM = /^0x[0-9a-fA-F]{40}$/
const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export function b58decode(s) {
  let n = 0n
  for (const c of s) {
    const i = B58.indexOf(c)
    if (i < 0) return null
    n = n * 58n + BigInt(i)
  }
  const out = []
  while (n > 0n) { out.unshift(Number(n % 256n)); n /= 256n }
  for (const c of s) { if (c === '1') out.unshift(0); else break }
  return Uint8Array.from(out)
}

// 'evm', 'solana' or null.
export function chainOf(address) {
  const a = String(address || '').trim()
  if (EVM.test(a)) return 'evm'
  if (SOL.test(a) && b58decode(a)?.length === 32) return 'solana'
  return null
}

// EVM addresses are stored in lowercase; Solana addresses are case-sensitive and kept as typed.
export function normWallet(address) {
  const a = String(address || '').trim()
  const c = chainOf(a)
  return c === 'evm' ? a.toLowerCase() : c === 'solana' ? a : null
}

export const CHAIN_NAME = { evm: 'EVM', solana: 'Solana' }
