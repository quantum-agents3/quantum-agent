// Deploys NFT -> staking -> $QAPE (mints 36% into staking) and wires them up.
//
// Required env:
//   DEPLOYER_KEY       private key of the deployer (owner)
//   PRICE_FEED         Chainlink ETH/USD proxy on Robinhood Chain (from docs.chain.link)
//   LP_WALLET          receives 4% of $QAPE for liquidity
//   COMMUNITY_WALLET   receives 60% of $QAPE for community rewards
// Optional env:
//   UNREVEALED_URI     metadata shown before reveal (default: placeholder)
//   FALLBACK_PRICE_WEI fixed price per paid mint, used only if PRICE_FEED is empty
//   STAKING_DAYS       how long the staking pool streams (default 365)
//   START_STAKING=1    start the reward stream right away
//   PASS_SIGNER        address that signs free-mint passes (api/pass.js); unset = no free mints
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  const env = (k, d) => process.env[k] ?? d;
  const feed = env("PRICE_FEED", ethers.ZeroAddress);
  const lp = env("LP_WALLET");
  const community = env("COMMUNITY_WALLET");
  if (!lp || !community) throw new Error("Set LP_WALLET and COMMUNITY_WALLET");
  if (feed === ethers.ZeroAddress && !process.env.FALLBACK_PRICE_WEI) {
    throw new Error("Set PRICE_FEED (Chainlink ETH/USD) or FALLBACK_PRICE_WEI");
  }

  console.log(`Network ${network.name}, deployer ${deployer.address}`);

  const nft = await (await ethers.getContractFactory("QuantumApeClub")).deploy(
    deployer.address,
    feed,
    BigInt(env("FALLBACK_PRICE_WEI", "0")),
    env("UNREVEALED_URI", "ipfs://REPLACE_WITH_UNREVEALED_CID/hidden.json"),
    deployer.address
  );
  await nft.waitForDeployment();
  console.log("QuantumApeClub", await nft.getAddress());

  const staking = await (await ethers.getContractFactory("ApeStaking")).deploy(await nft.getAddress(), deployer.address);
  await staking.waitForDeployment();
  console.log("ApeStaking    ", await staking.getAddress());

  const token = await (await ethers.getContractFactory("QapeToken")).deploy(await staking.getAddress(), lp, community);
  await token.waitForDeployment();
  console.log("QapeToken     ", await token.getAddress());

  await (await staking.setRewardToken(await token.getAddress())).wait();
  // transfers start paused; the staking vault stays usable
  await (await nft.setTransferExempt(await staking.getAddress(), true)).wait();

  if (process.env.PASS_SIGNER) {
    await (await nft.setPassSigner(process.env.PASS_SIGNER)).wait();
    console.log("Pass signer   ", process.env.PASS_SIGNER);
  }

  const days = BigInt(env("STAKING_DAYS", "365"));
  if (process.env.START_STAKING === "1") {
    await (await staking.start(days * 86400n)).wait();
    console.log(`Staking started for ${days} days`);
  }

  const out = {
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    nft: await nft.getAddress(),
    staking: await staking.getAddress(),
    token: await token.getAddress(),
  };
  const file = path.join(__dirname, "..", "..", "web", "src", "deployments.json");
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  all[out.chainId] = out;
  fs.writeFileSync(file, JSON.stringify(all, null, 2) + "\n");
  console.log(`Saved addresses to ${path.relative(process.cwd(), file)}`);
  console.log("Next: verify contracts, then nft.setMintOpen(true) when ready.");
  console.log("Transfers are paused: nft.setTransfersPaused(false) to allow trading.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
