import { secp256k1 } from '@noble/curves/secp256k1.js'
import { keccak_256 } from '@noble/hashes/sha3.js'

// Wallet ownership check: the member signs a fixed, free message (EIP-191
// personal_sign) and we recover the signing address from the signature.
// The message names the wallet and invite code, so a signature only ever
// proves "this wallet belongs to this early access member".

export function walletMessage(wallet, ref) {
  return [
    'Quantum Agent: wallet check',
    '',
    'I own this wallet and use it for Quantum Agent early access.',
    '',
    `Wallet: ${wallet.toLowerCase()}`,
    `Invite code: ${ref}`,
    '',
    'Signing is free. It does not send a transaction and gives no access to your funds.',
  ].join('\n')
}

const enc = new TextEncoder()
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('')

// keccak256("\x19Ethereum Signed Message:\n" + len + message)
function personalHash(message) {
  const m = enc.encode(message)
  const prefix = enc.encode(`\x19Ethereum Signed Message:\n${m.length}`)
  const all = new Uint8Array(prefix.length + m.length)
  all.set(prefix)
  all.set(m, prefix.length)
  return keccak_256(all)
}

// Returns the lowercase 0x address that signed `message`, or null for a bad signature.
export function recoverAddress(message, signature) {
  const s = String(signature || '').replace(/^0x/, '')
  if (!/^[0-9a-fA-F]{130}$/.test(s)) return null
  const bytes = Uint8Array.from(s.match(/../g), h => parseInt(h, 16))
  let v = bytes[64]
  if (v >= 27) v -= 27
  if (v !== 0 && v !== 1) return null
  const rec = new Uint8Array(65)
  rec[0] = v
  rec.set(bytes.subarray(0, 64), 1)
  try {
    const pub = secp256k1.recoverPublicKey(rec, personalHash(message), { prehash: false })
    const full = secp256k1.Point.fromBytes(pub).toBytes(false) // uncompressed 04 || x || y
    return '0x' + hex(keccak_256(full.subarray(1)).subarray(12))
  } catch {
    return null
  }
}
