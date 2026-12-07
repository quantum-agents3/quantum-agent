import { createPublicClient, createWalletClient, custom, defineChain, http, parseAbi } from 'viem'
import deployments from './deployments.json'

// Pick the network with VITE_CHAIN_ID (4663 mainnet, 46630 testnet, 31337 local).
const CHAINS = {
  4663: {
    name: 'Robinhood Chain',
    rpc: 'https://rpc.mainnet.chain.robinhood.com',
    explorer: 'https://robinhoodchain.blockscout.com',
  },
  46630: {
    name: 'Robinhood Chain Testnet',
    rpc: 'https://rpc.testnet.chain.robinhood.com',
    explorer: 'https://explorer.testnet.chain.robinhood.com',
  },
  31337: { name: 'Localhost', rpc: 'http://127.0.0.1:8545', explorer: '' },
}

export const CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 4663)
const cfg = CHAINS[CHAIN_ID] || CHAINS[4663]
const rpc = import.meta.env.VITE_RPC_URL || cfg.rpc

export const chain = defineChain({
  id: CHAIN_ID,
  name: cfg.name,
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [rpc] } },
  blockExplorers: cfg.explorer ? { default: { name: 'Explorer', url: cfg.explorer } } : undefined,
})

export const explorer = cfg.explorer
export const addresses = deployments[CHAIN_ID] || null
export const deployed = Boolean(addresses)

export const client = createPublicClient({ chain, transport: http(rpc), batch: { multicall: false } })

export const nftAbi = parseAbi([
  'function totalMinted() view returns (uint256)',
  'function mintOpen() view returns (bool)',
  'function revealed() view returns (bool)',
  'function revealOffset() view returns (uint256)',
  'function unitPriceWei() view returns (uint256)',
  'function quote(address wallet, uint256 quantity) view returns (uint256)',
  'function mintedBy(address) view returns (uint256)',
  'function tokensOfOwner(address) view returns (uint256[])',
  'function isApprovedForAll(address owner, address operator) view returns (bool)',
  'function setApprovalForAll(address operator, bool approved)',
  'function mint(uint256 quantity) payable',
  'error MintClosed()', 'error ZeroQuantity()', 'error SoldOut()', 'error WalletLimit()',
  'error WrongPayment(uint256 required)', 'error BadPrice()', 'error StalePrice()', 'error NoContracts()',
])

export const stakingAbi = parseAbi([
  'function stake(uint256[] ids)',
  'function unstake(uint256[] ids)',
  'function claim()',
  'function stakedOf(address) view returns (uint256[])',
  'function earned(address) view returns (uint256)',
  'function totalStaked() view returns (uint256)',
  'function dailyPerApe() view returns (uint256)',
  'function periodFinish() view returns (uint256)',
  'function rewardRate() view returns (uint256)',
  'error NotStaker()', 'error NoIds()',
])

export const tokenAbi = parseAbi(['function balanceOf(address) view returns (uint256)'])

const ERRORS = {
  MintClosed: 'Mint is not open yet.',
  SoldOut: 'Not enough apes left for that amount.',
  WalletLimit: 'That would pass the 6 per wallet limit.',
  WrongPayment: 'Price moved. Refresh and try again.',
  StalePrice: 'Price oracle is updating. Try again in a minute.',
  BadPrice: 'Price oracle unavailable. Try again shortly.',
  NoContracts: 'Mint from a regular wallet, not a contract.',
  NotStaker: 'You did not stake that ape.',
}

export function errorText(e) {
  const name = e?.cause?.data?.errorName || e?.data?.errorName || e?.walk?.((x) => x?.data?.errorName)?.data?.errorName
  if (name && ERRORS[name]) return ERRORS[name]
  const msg = e?.shortMessage || e?.message || 'Something went wrong.'
  if (/rejected|denied/i.test(msg)) return 'You rejected the request in your wallet.'
  if (/insufficient funds/i.test(msg)) return 'Not enough ETH for this mint plus gas.'
  return msg.split('\n')[0]
}

// ---------------------------------------------------------------- wallet

export const injected = () => (typeof window !== 'undefined' ? window.ethereum : undefined)

export function walletClient(account) {
  return createWalletClient({ account, chain, transport: custom(injected()) })
}

export async function ensureChain() {
  const eth = injected()
  const hex = '0x' + CHAIN_ID.toString(16)
  if ((await eth.request({ method: 'eth_chainId' })) === hex) return
  try {
    await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] })
  } catch (e) {
    if (e?.code !== 4902 && e?.data?.originalError?.code !== 4902) throw e
    await eth.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: hex,
        chainName: chain.name,
        nativeCurrency: chain.nativeCurrency,
        rpcUrls: [rpc],
        blockExplorerUrls: cfg.explorer ? [cfg.explorer] : undefined,
      }],
    })
  }
}
