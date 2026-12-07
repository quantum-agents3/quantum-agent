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
/** Project account on X. */
export const xUrl = 'https://x.com/hiroku1122'
/** Collection page on OpenSea (mainnet only). */
export const opensea = CHAIN_ID === 4663 ? 'https://opensea.io/collection/quantum-ape-club-240342716' : null
export const addresses = deployments[CHAIN_ID] || null
export const deployed = Boolean(addresses)

export const client = createPublicClient({ chain, transport: http(rpc), batch: { multicall: false } })

export const nftAbi = parseAbi([
  'function totalMinted() view returns (uint256)',
  'function mintOpen() view returns (bool)',
  'function revealed() view returns (bool)',
  'function revealOffset() view returns (uint256)',
  'function unitPriceWei() view returns (uint256)',
  'function quote(uint256 quantity) view returns (uint256)',
  'function quoteWithPass(uint256 quantity) view returns (uint256)',
  'function freeClaimed(address) view returns (bool)',
  'function passSigner() view returns (address)',
  'function mintWithPass(uint256 quantity, uint256 deadline, bytes signature) payable',
  'function mintedBy(address) view returns (uint256)',
  'function tokensOfOwner(address) view returns (uint256[])',
  'function isApprovedForAll(address owner, address operator) view returns (bool)',
  'function setApprovalForAll(address operator, bool approved)',
  'function mint(uint256 quantity) payable',
  'error MintClosed()', 'error ZeroQuantity()', 'error SoldOut()', 'error WalletLimit()',
  'error WrongPayment(uint256 required)', 'error BadPrice()', 'error StalePrice()', 'error NoContracts()',
  'error FreeMintsOff()', 'error AlreadyClaimed()', 'error PassExpired()', 'error BadPass()',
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
  FreeMintsOff: 'Free mints are switched off right now. Paid mints still work.',
  AlreadyClaimed: 'This wallet already claimed its free ape.',
  PassExpired: 'Your free mint pass expired. Check eligibility again.',
  BadPass: 'That free mint pass is not valid for this wallet.',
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

export const CHAIN_HEX = '0x' + CHAIN_ID.toString(16)


// The provider the user picked in the connect modal (EIP-6963), else window.ethereum.
let active = null
export const setActiveProvider = (p) => { active = p }
export const injected = () => active || (typeof window !== 'undefined' ? window.ethereum : undefined)

export function walletClient(account) {
  return createWalletClient({ account, chain, transport: custom(injected()) })
}

/** Ask the wallet to move to our chain, adding it first if the wallet has never seen it. */
export async function ensureChain(eth = injected()) {
  if ((await eth.request({ method: 'eth_chainId' })) === CHAIN_HEX) return
  try {
    await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_HEX }] })
  } catch (e) {
    const code = e?.code ?? e?.data?.originalError?.code
    const unknown = code === 4902 || /unrecognized|not been added|unknown chain|not supported/i.test(e?.message || '')
    if (!unknown) throw e
    await eth.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: CHAIN_HEX,
        chainName: chain.name,
        nativeCurrency: chain.nativeCurrency,
        rpcUrls: [cfg.rpc], // public RPC, never a private VITE_RPC_URL
        blockExplorerUrls: cfg.explorer ? [cfg.explorer] : undefined,
      }],
    })
  }
}

/** Ask the wallet to show $QAPE in its token list. */
export async function watchQape() {
  if (!addresses) return
  await injected().request({
    method: 'wallet_watchAsset',
    params: { type: 'ERC20', options: { address: addresses.token, symbol: 'QAPE', decimals: 18 } },
  })
}

/** Wallets announced through EIP-6963, plus a plain window.ethereum fallback. */
export function discoverWallets(onChange) {
  if (typeof window === 'undefined') return () => {}
  const found = new Map()
  const emit = () => {
    const list = [...found.values()]
    if (!list.length && window.ethereum) {
      list.push({ info: { uuid: 'injected', name: window.ethereum.isRabby ? 'Rabby' : window.ethereum.isMetaMask ? 'MetaMask' : window.ethereum.isCoinbaseWallet ? 'Coinbase Wallet' : 'Browser wallet', rdns: 'injected', icon: '' }, provider: window.ethereum })
    }
    onChange(list)
  }
  const on = (e) => { found.set(e.detail.info.rdns || e.detail.info.uuid, e.detail); emit() }
  window.addEventListener('eip6963:announceProvider', on)
  window.dispatchEvent(new Event('eip6963:requestProvider'))
  emit()
  const t = setTimeout(emit, 400)
  return () => { window.removeEventListener('eip6963:announceProvider', on); clearTimeout(t) }
}
