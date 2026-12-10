---
name: eth-nft-mint
description: Deploy an ERC-721 contract and mint an NFT on Ethereum (Sepolia testnet by default, mainnet or an L2 when asked) with Foundry. Use when the user asks to create, deploy or mint an NFT on Ethereum or an EVM chain.
---

# Mint an NFT on Ethereum

Deploy a small ERC-721 contract with Foundry, upload metadata, then mint to a wallet.

## Ground rules

- Default to **Sepolia testnet**. Use mainnet (or Base/another L2) only when the user says so, and confirm before any mainnet transaction: it spends real ETH and cannot be undone.
- **Never ask for, print, store or commit a private key or seed phrase.** The user signs on their own machine, either with a Foundry keystore (`cast wallet import`, password prompt) or with a browser wallet. Do not put keys in `.env` files inside the repo.
- RPC URLs with API keys (Alchemy, Infura) go in environment variables, never in committed files.
- Show the user the contract address and transaction hash after each step, with an Etherscan link (`https://sepolia.etherscan.io/tx/<hash>` or `https://etherscan.io/tx/<hash>`).

## 1. Set up

```bash
curl -L https://foundry.paradigm.xyz | bash && foundryup   # installs forge and cast
forge init nft && cd nft
forge install OpenZeppelin/openzeppelin-contracts
echo '@openzeppelin/=lib/openzeppelin-contracts/' > remappings.txt
cast wallet import deployer --interactive                  # user pastes key into a hidden prompt, stored encrypted
export RPC_URL=https://ethereum-sepolia-rpc.publicnode.com # or the user's own Alchemy/Infura URL
```

The deployer wallet needs ETH for gas. On Sepolia, get test ETH from a faucet (for example Google Cloud's or Alchemy's Sepolia faucet).

## 2. Contract

`src/MyNFT.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721URIStorage, ERC721} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract MyNFT is ERC721URIStorage, Ownable {
    uint256 public nextId;

    constructor(string memory name_, string memory symbol_)
        ERC721(name_, symbol_)
        Ownable(msg.sender)
    {}

    function mint(address to, string calldata uri) external onlyOwner returns (uint256 id) {
        id = nextId++;
        _safeMint(to, id);
        _setTokenURI(id, uri);
    }
}
```

Only the owner can mint. For a public mint (anyone mints from a site), drop `onlyOwner`, add a `maxSupply` check and, if it is paid, a `msg.value` price check plus an owner-only `withdraw()`.

Build and test: `forge build` then `forge test`.

## 3. Metadata

Each token URI points to JSON in the standard OpenSea format:

```json
{
  "name": "Quantum Agent #0",
  "description": "Early access pass",
  "image": "ipfs://<image-cid>",
  "attributes": [{ "trait_type": "Tier", "value": "Genesis" }]
}
```

Host the image and JSON on IPFS (Pinata, Filebase) for permanence, or on any HTTPS URL (for example Vercel Blob, public access). The URI passed to `mint` is the JSON's URL, not the image's.

## 4. Deploy

```bash
forge create src/MyNFT.sol:MyNFT \
  --rpc-url $RPC_URL --account deployer --broadcast \
  --constructor-args "Quantum Agent" "QAGENT"
```

Note the `Deployed to:` address as `$NFT`. To verify the source on Etherscan add `--verify --etherscan-api-key $ETHERSCAN_API_KEY`.

## 5. Mint

```bash
cast send $NFT "mint(address,string)" <recipient> "ipfs://<metadata-cid>" \
  --rpc-url $RPC_URL --account deployer
```

Check it:

```bash
cast call $NFT "ownerOf(uint256)(address)" 0 --rpc-url $RPC_URL
cast call $NFT "tokenURI(uint256)(string)" 0 --rpc-url $RPC_URL
```

The NFT then shows in MetaMask (Import NFT: contract address + token ID) and on OpenSea (testnets: testnets.opensea.io).

## Going to mainnet

Run the same steps with a mainnet RPC URL only after the Sepolia run works. Before deploying, run `cast gas-price --rpc-url $RPC_URL` and tell the user the rough cost (deploy is about 1.5M gas, each mint about 150k gas), then ask them to confirm.
