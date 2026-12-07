// Free-mint pass. GET /api/pass?wallet=0x...
//
// Checks the wallet on Ethereum mainnet:
//   - at least MIN_TX transactions sent (its nonce)
//   - first transaction at least MIN_AGE_DAYS old (from Etherscan)
// If both pass, signs an EIP-712 FreeMintPass(wallet, deadline) with PASS_SIGNER_KEY,
// which QuantumApeClub.mintWithPass checks on-chain. Paid mints need no pass.
//
// Vercel env: PASS_SIGNER_KEY (sensitive), ETHERSCAN_API_KEY (sensitive),
// optional ETH_RPC_URL, MIN_TX (50), MIN_AGE_DAYS (30), VITE_CHAIN_ID.
import { createPublicClient, http, isAddress, getAddress } from 'viem'
import { mainnet } from 'viem/chains'
import { privateKeyToAccount } from 'viem/accounts'
import deployments from '../src/deployments.json' with { type: 'json' }

const MIN_TX = Number(process.env.MIN_TX || 50)
const MIN_AGE_DAYS = Number(process.env.MIN_AGE_DAYS || 30)
const CHAIN_ID = Number(process.env.VITE_CHAIN_ID || 4663)
const PASS_TTL = 30 * 60 // seconds

const eth = createPublicClient({ chain: mainnet, transport: http(process.env.ETH_RPC_URL || 'https://ethereum-rpc.publicnode.com') })

async function firstTxTime(wallet) {
  const u = new URL('https://api.etherscan.io/v2/api')
  Object.entries({
    chainid: '1', module: 'account', action: 'txlist', address: wallet,
    startblock: '0', endblock: '99999999', page: '1', offset: '1', sort: 'asc',
    apikey: process.env.ETHERSCAN_API_KEY,
  }).forEach(([k, v]) => u.searchParams.set(k, v))
  const r = await fetch(u)
  const j = await r.json()
  if (j.status === '0' && /no transactions/i.test(j.message || '')) return null
  if (j.status !== '1' || !Array.isArray(j.result)) throw new Error('Etherscan: ' + (j.result || j.message))
  return j.result[0] ? Number(j.result[0].timeStamp) : null
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const raw = String(req.query?.wallet || '')
  if (!isAddress(raw)) return res.status(400).json({ ok: false, reason: 'Not a wallet address.' })
  const wallet = getAddress(raw)
  const nft = deployments[CHAIN_ID]?.nft
  if (!nft || !process.env.PASS_SIGNER_KEY || !process.env.ETHERSCAN_API_KEY) {
    return res.status(503).json({ ok: false, reason: 'Free mint passes are not set up yet.' })
  }

  let txCount, first
  try {
    ;[txCount, first] = await Promise.all([eth.getTransactionCount({ address: wallet }), firstTxTime(wallet)])
  } catch (e) {
    console.error('pass check failed', e)
    return res.status(502).json({ ok: false, reason: 'Could not read Ethereum mainnet. Try again in a minute.' })
  }
  const now = Math.floor(Date.now() / 1000)
  const ageDays = first ? Math.floor((now - first) / 86400) : 0
  const checks = { txCount, minTx: MIN_TX, ageDays, minAgeDays: MIN_AGE_DAYS }

  const fails = []
  if (txCount < MIN_TX) fails.push(`This wallet has sent ${txCount} transactions on Ethereum mainnet; the free mint needs ${MIN_TX}.`)
  if (ageDays < MIN_AGE_DAYS) fails.push(first
    ? `This wallet's first Ethereum mainnet transaction is ${ageDays} days old; the free mint needs ${MIN_AGE_DAYS}.`
    : `This wallet has no Ethereum mainnet history; the free mint needs a wallet at least ${MIN_AGE_DAYS} days old.`)
  if (fails.length) return res.status(200).json({ ok: false, reason: fails.join(' '), checks })

  const deadline = now + PASS_TTL
  const signer = privateKeyToAccount(process.env.PASS_SIGNER_KEY)
  const signature = await signer.signTypedData({
    domain: { name: 'Quantum Ape Club', version: '1', chainId: CHAIN_ID, verifyingContract: nft },
    types: { FreeMintPass: [{ name: 'wallet', type: 'address' }, { name: 'deadline', type: 'uint256' }] },
    primaryType: 'FreeMintPass',
    message: { wallet, deadline: BigInt(deadline) },
  })
  return res.status(200).json({ ok: true, deadline, signature, checks })
}
