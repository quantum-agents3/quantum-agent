# Quantum Ape Club

1997 animated pixel apes on Robinhood Chain (chain ID 4663). First mint per wallet is free,
the rest cost $0.10 each in ETH. Stake apes to farm $QAPE.

```
contracts/   Solidity + Hardhat: NFT, $QAPE token, staking vault, tests, deploy script
art/         generator: writes the 1997 animated SVGs + metadata for IPFS
web/         site (Vite + React + viem): mint, stake/farm, gallery, tokenomics, FAQ
```

The art code lives in `web/src/art/ape.js` and is shared by the site and the generator, so
the gallery always matches the files on IPFS.

## Spec

| | |
|---|---|
| Supply | 1,997 (token ids 1–1997) |
| Per wallet | 6 (1 free + 5 paid) |
| Paid mint | $0.10 each, in ETH, priced by Chainlink ETH/USD (falls back to a fixed wei price if no feed is set) |
| Royalty | 5% (ERC-2981) |
| $QAPE supply | 66,000,000, fixed, minted once at deploy |
| Staking pool | 36% = 23,760,000, streamed over `STAKING_DAYS` (default 365), split equally per staked ape |
| Liquidity | 4% = 2,640,000 → `LP_WALLET` |
| Community | 60% = 39,600,000 → `COMMUNITY_WALLET` |

## Contracts

```bash
cd contracts
npm install
npx hardhat test          # 15 tests
```

Hardhat compiles with the solc-js package from npm (works offline / behind proxies). Set
`HARDHAT_NATIVE_SOLC=1` to use the faster native compiler.

### Deploy to Robinhood Chain

1. Look up the **ETH/USD proxy address** for Robinhood Chain mainnet on Chainlink's
   price feed page (docs.chain.link → Data Feeds → Price Feed Addresses). Don't copy one
   from a random sheet.
2. Fill `contracts/.env` from `.env.example` (never commit it), then:

```bash
set -a; source .env; set +a
npm run deploy:testnet     # rehearse on testnet (46630) first
npm run deploy:robinhood
```

The script deploys NFT → staking → $QAPE (which mints 36% straight into staking), links them
and writes the addresses to `web/src/deployments.json`.

3. Verify the contracts on the explorer.
4. Upload `art/out/hidden/` to IPFS and call `setUnrevealedURI("ipfs://<CID>/hidden.json")`
   if you didn't pass `UNREVEALED_URI` at deploy.
5. `setMintOpen(true)` to go live. `staking.start(seconds)` to start the $QAPE stream
   (or deploy with `START_STAKING=1`).
6. After mint-out: `reveal("ipfs://<METADATA_CID>/")` (see Reveal below), then `freezeMetadata()`.
7. `withdraw(to)` to collect mint ETH.

Transfer ownership to a multisig (e.g. Safe) after launch: `transferOwnership` + `acceptOwnership`.

## Art + reveal

```bash
cd art
node generate.mjs            # out/images/1..1997.svg, out/hidden/, out/RARITY.md
```

Every ape has a **Quantum State** (Superposition 31%, Entangled 33%, Tunneling 30%, Collapsed 6%),
and many carry a quantum background (Orbits, Wavefunction, Bloch Sphere) or a particle (Qubit Orb,
Electron, Photon). Quantum fur is 8% and flashes a cyan/magenta split when it glitches.

Each ape mixes pixel sizes on a 32×32 canvas: chunky 1 px for the silhouette, fur, hats and
clothes; ½ px for the outline, eyes, mouths, seams, chains and smoke; ¼ px for catchlights,
sparkles, stitches and grid lines.

The art is open and deterministic, so token numbers are shuffled at reveal to stop people
timing mints for rare apes:

1. Upload `out/images` to IPFS → `IMAGES_CID`.
2. Call `reveal("ipfs://placeholder/")` once. This fixes `revealOffset` on-chain.
3. `IMAGES_CID=... REVEAL_OFFSET=<revealOffset()> node generate.mjs`, upload `out/metadata` → `METADATA_CID`.
4. Call `reveal("ipfs://<METADATA_CID>/")` again (offset stays fixed), check a few tokens, then `freezeMetadata()`.

Token `T` shows art `((T - 1 + revealOffset) % 1997) + 1`.

## Website

```bash
cd web
npm install
npm run dev                        # mainnet config by default
VITE_CHAIN_ID=46630 npm run dev    # testnet
VITE_CHAIN_ID=31337 npm run dev    # local hardhat node
npm run build                      # static site in dist/
```

Optional `VITE_RPC_URL` points the site at your own RPC (Alchemy, QuickNode…); the public
Robinhood RPC is rate-limited. Before contracts are deployed the site runs in "pre-launch"
mode: everything renders, mint/stake buttons are disabled.

### Hosting

Live at https://quantum-ape-club.vercel.app (Vercel project `quantum-ape-club`, root
`quantum-ape-club/web`, production branch `claude/gifted-mayer-krns4i`). Every push to that
branch redeploys. The site is built with `VITE_CHAIN_ID=4663` (mainnet), set in the Vercel
project's environment variables; set it to `46630` for the testnet contracts.

### Deployed contracts

| | Mainnet (4663) | Testnet (46630) |
|---|---|---|
| QuantumApeClub | `0x655f9c678ABAE5f88AA1b15B8799ef53671f8922` | `0x5384171e2470beFE2478F35444897b17b1584B60` |
| ApeStaking | `0x39032B2B8E2C3463c08CBB4f755cBAd801AA3214` | `0x23A20fcecC3F79b206B10e06462fb422A1A9afCa` |
| QapeToken | `0xAFCfD3eBd51F4EC910800c1e22dff2b7e4d68Ae0` | `0x5F0C89087B5D902277Ac15b68B8D506E7115043C` |

Mainnet: mint closed and transfers paused at deploy, fixed fallback price (no Chainlink
feed set), free mint behind passes from `web/api/pass.js` (signer
`0x634eAe04405086d7fd8C3D1AB5eAd724cD3Df1AE`), staking stream 2026-12-07 to 2027-12-07.
The first mainnet deployment (NFT `0x4A4a…fFd6`) is abandoned: mint never opened.

The pass function needs two Vercel env vars, both Sensitive: `PASS_SIGNER_KEY` (the
signer's private key) and `ETHERSCAN_API_KEY`.

## Before mainnet: read this

- **Get an audit** or at least a second reviewer on `contracts/`. Tests cover the main paths,
  not every edge.
- **Free mint is sybil-able.** Anyone can make many wallets and take 1 free ape each. The
  contract blocks contract callers (`msg.sender == tx.origin`) so it can't be farmed in one
  transaction, but that also means smart-contract wallets (Safe, some smart accounts) can't
  mint. Add an allowlist/signature if that matters.
- **Oracle:** price is rejected if the feed is older than `maxPriceAge` (1h). Set it to the
  feed's heartbeat. If the feed breaks, switch to a fixed price with `setPriceFeed(0x0, 0)` +
  `setFallbackPrice(wei)`.
- **Staking:** $QAPE earned while nobody is staked stays in the vault; after the period ends
  `sweepLeftover(to)` sends only that unearned part out. Earned rewards stay claimable forever.
- The owner controls metadata until `freezeMetadata()`, mint open/close, price source and
  withdrawals. Say so publicly, and move ownership to a multisig.
