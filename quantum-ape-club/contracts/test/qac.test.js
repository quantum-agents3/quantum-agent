const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const ETH_USD = 3000n * 10n ** 8n; // $3000, 8 decimals
const UNIT = (10n ** 17n * 10n ** 8n + ETH_USD - 1n) / ETH_USD; // $0.10 in wei, rounded up
const DAY = 86400n;
const YEAR = 365n * DAY;

async function deploy() {
  const [owner, alice, bob, lp, community, signer, mallory] = await ethers.getSigners();
  const feed = await (await ethers.getContractFactory("MockPriceFeed")).deploy(8, ETH_USD);
  const nft = await (await ethers.getContractFactory("QuantumApeClub")).deploy(
    owner.address, await feed.getAddress(), 0, "ipfs://hidden.json", owner.address
  );
  const staking = await (await ethers.getContractFactory("ApeStaking")).deploy(await nft.getAddress(), owner.address);
  const token = await (await ethers.getContractFactory("QapeToken")).deploy(
    await staking.getAddress(), lp.address, community.address
  );
  await staking.setRewardToken(await token.getAddress());
  await nft.setTransferExempt(await staking.getAddress(), true);
  await nft.setMintOpen(true);
  await nft.setPassSigner(signer.address);
  const pass = async (wallet, deadline, by = signer) => by.signTypedData(
    { name: "Quantum Ape Club", version: "1", chainId: (await ethers.provider.getNetwork()).chainId, verifyingContract: await nft.getAddress() },
    { FreeMintPass: [{ name: "wallet", type: "address" }, { name: "deadline", type: "uint256" }] },
    { wallet, deadline }
  );
  const later = async () => BigInt(await time.latest()) + 600n;
  return { owner, alice, bob, lp, community, signer, mallory, feed, nft, staking, token, pass, later };
}

describe("QuantumApeClub mint", () => {
  it("prices one paid mint at $0.10 of ETH from the feed", async () => {
    const { nft } = await loadFixture(deploy);
    expect(await nft.unitPriceWei()).to.equal(UNIT);
  });

  it("paid mint is open to any wallet; no free ape without a pass", async () => {
    const { nft, alice } = await loadFixture(deploy);
    expect(await nft.quote(1)).to.equal(UNIT);
    expect(await nft.quoteWithPass(6)).to.equal(5n * UNIT);
    await expect(nft.connect(alice).mint(1)).to.be.revertedWithCustomError(nft, "WrongPayment");
    await nft.connect(alice).mint(2, { value: 2n * UNIT });
    expect(await nft.tokensOfOwner(alice.address)).to.deep.equal([1n, 2n]);
  });

  it("a signed pass gives one free ape, once, and only to its wallet", async () => {
    const { nft, alice, bob, mallory, pass, later } = await loadFixture(deploy);
    const dl = await later();
    const sig = await pass(alice.address, dl);
    await expect(nft.connect(bob).mintWithPass(1, dl, sig)).to.be.revertedWithCustomError(nft, "BadPass");
    await expect(nft.connect(alice).mintWithPass(1, dl, await pass(alice.address, dl, mallory))).to.be.revertedWithCustomError(nft, "BadPass");
    await expect(nft.connect(alice).mintWithPass(1, dl, sig)).to.emit(nft, "FreeClaimed").withArgs(alice.address);
    expect(await nft.balanceOf(alice.address)).to.equal(1);
    expect(await nft.freeClaimed(alice.address)).to.equal(true);
    await expect(nft.connect(alice).mintWithPass(1, dl, sig)).to.be.revertedWithCustomError(nft, "AlreadyClaimed");
  });

  it("pass mint: free first ape plus paid extras; expired passes and passes-off rejected", async () => {
    const { nft, alice, bob, pass, later } = await loadFixture(deploy);
    const dl = await later();
    await expect(nft.connect(alice).mintWithPass(3, dl, await pass(alice.address, dl), { value: UNIT })).to.be.revertedWithCustomError(nft, "WrongPayment");
    await nft.connect(alice).mintWithPass(3, dl, await pass(alice.address, dl), { value: 2n * UNIT });
    expect(await nft.balanceOf(alice.address)).to.equal(3);
    const old = BigInt(await time.latest()) - 1n;
    await expect(nft.connect(bob).mintWithPass(1, old, await pass(bob.address, old))).to.be.revertedWithCustomError(nft, "PassExpired");
    await nft.setPassSigner(ethers.ZeroAddress);
    await expect(nft.connect(bob).mintWithPass(1, dl, await pass(bob.address, dl))).to.be.revertedWithCustomError(nft, "FreeMintsOff");
  });

  it("free ape still fits after paid mints, inside the 6 cap", async () => {
    const { nft, alice, pass, later } = await loadFixture(deploy);
    await nft.connect(alice).mint(5, { value: 5n * UNIT });
    const dl = await later();
    await expect(nft.connect(alice).mintWithPass(2, dl, await pass(alice.address, dl), { value: UNIT })).to.be.revertedWithCustomError(nft, "WalletLimit");
    await nft.connect(alice).mintWithPass(1, dl, await pass(alice.address, dl));
    expect(await nft.balanceOf(alice.address)).to.equal(6);
  });

  it("caps at 6 per wallet", async () => {
    const { nft, alice } = await loadFixture(deploy);
    await nft.connect(alice).mint(6, { value: 6n * UNIT });
    await expect(nft.connect(alice).mint(1, { value: UNIT })).to.be.revertedWithCustomError(nft, "WalletLimit");
    await expect(nft.connect(alice).mint(7, { value: 7n * UNIT })).to.be.revertedWithCustomError(nft, "WalletLimit");
  });

  it("only owner sets the pass signer", async () => {
    const { nft, alice } = await loadFixture(deploy);
    await expect(nft.connect(alice).setPassSigner(alice.address)).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
  });

  it("refunds overpayment", async () => {
    const { nft, alice } = await loadFixture(deploy);
    const before = await ethers.provider.getBalance(alice.address);
    const tx = await nft.connect(alice).mint(3, { value: ethers.parseEther("1") });
    const r = await tx.wait();
    const gas = r.gasUsed * r.gasPrice;
    expect(await ethers.provider.getBalance(alice.address)).to.equal(before - 3n * UNIT - gas);
    expect(await ethers.provider.getBalance(await nft.getAddress())).to.equal(3n * UNIT);
  });

  it("rejects stale or bad prices and falls back to a fixed price when no feed is set", async () => {
    const { nft, feed, alice, owner } = await loadFixture(deploy);
    await time.increase(2 * 3600);
    await expect(nft.connect(alice).mint(2, { value: ethers.parseEther("1") })).to.be.revertedWithCustomError(nft, "StalePrice");
    await feed.set(0);
    await expect(nft.unitPriceWei()).to.be.revertedWithCustomError(nft, "BadPrice");
    await nft.connect(owner).setPriceFeed(ethers.ZeroAddress, 0);
    await expect(nft.unitPriceWei()).to.be.revertedWithCustomError(nft, "BadPrice");
    await nft.connect(owner).setFallbackPrice(123n);
    expect(await nft.quote(3)).to.equal(369n);
  });

  it("is closed until opened and enforces max supply", async () => {
    const { nft, owner, alice } = await loadFixture(deploy);
    await nft.setMintOpen(false);
    await expect(nft.connect(alice).mint(1, { value: UNIT })).to.be.revertedWithCustomError(nft, "MintClosed");
    await nft.setMintOpen(true);
    for (let left = 1995; left > 0; left -= 200) await nft.ownerMint(owner.address, Math.min(200, left));
    await nft.connect(alice).mint(2, { value: 2n * UNIT });
    expect(await nft.totalSupply()).to.equal(1997);
    await expect(nft.ownerMint(owner.address, 1)).to.be.revertedWithCustomError(nft, "SoldOut");
  });

  it("serves hidden metadata until reveal, then can freeze", async () => {
    const { nft, alice } = await loadFixture(deploy);
    await nft.connect(alice).mint(1, { value: UNIT });
    expect(await nft.tokenURI(1)).to.equal("ipfs://hidden.json");
    await nft.reveal("ipfs://CID/");
    expect(await nft.tokenURI(1)).to.equal("ipfs://CID/1.json");
    const offset = await nft.revealOffset();
    expect(offset).to.be.lt(1997);
    await nft.reveal("ipfs://CID2/");
    expect(await nft.revealOffset()).to.equal(offset); // fixed at first reveal
    await nft.freezeMetadata();
    await expect(nft.reveal("ipfs://other/")).to.be.revertedWithCustomError(nft, "Frozen");
  });

  it("only owner withdraws; royalties 5%", async () => {
    const { nft, alice, owner } = await loadFixture(deploy);
    await nft.connect(alice).mint(3, { value: 3n * UNIT });
    await expect(nft.connect(alice).withdraw(alice.address)).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    await expect(nft.withdraw(owner.address)).to.changeEtherBalance(owner, 3n * UNIT);
    const [, royalty] = await nft.royaltyInfo(1, 10000);
    expect(royalty).to.equal(500);
  });
});

describe("QuantumApeClub transfer pause", () => {
  it("starts paused: no wallet-to-wallet transfers, but staking works", async () => {
    const { nft, staking, alice, bob } = await loadFixture(deploy);
    expect(await nft.transfersPaused()).to.equal(true);
    await nft.connect(alice).mint(2, { value: 2n * UNIT });
    await expect(nft.connect(alice).transferFrom(alice.address, bob.address, 1)).to.be.revertedWithCustomError(nft, "TransfersArePaused");
    await nft.connect(alice).approve(bob.address, 1);
    await expect(nft.connect(bob).transferFrom(alice.address, bob.address, 1)).to.be.revertedWithCustomError(nft, "TransfersArePaused");
    await nft.connect(alice).setApprovalForAll(await staking.getAddress(), true);
    await staking.start(YEAR);
    await staking.connect(alice).stake([1, 2]);
    await staking.connect(alice).unstake([1]);
    expect(await nft.ownerOf(1)).to.equal(alice.address);
  });

  it("owner resumes and re-pauses; openTransfersForever is final", async () => {
    const { nft, alice, bob } = await loadFixture(deploy);
    await nft.connect(alice).mint(1, { value: UNIT });
    await expect(nft.connect(alice).setTransfersPaused(false)).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    await nft.setTransfersPaused(false);
    await nft.connect(alice).transferFrom(alice.address, bob.address, 1);
    expect(await nft.ownerOf(1)).to.equal(bob.address);
    await nft.setTransfersPaused(true);
    await expect(nft.connect(bob).transferFrom(bob.address, alice.address, 1)).to.be.revertedWithCustomError(nft, "TransfersArePaused");
    await nft.openTransfersForever();
    await expect(nft.setTransfersPaused(true)).to.be.revertedWithCustomError(nft, "OpenForever");
    await nft.connect(bob).transferFrom(bob.address, alice.address, 1);
    expect(await nft.ownerOf(1)).to.equal(alice.address);
  });
});

describe("$QAPE token", () => {
  it("mints 66M split 36% / 4% / 60%", async () => {
    const { token, staking, lp, community } = await loadFixture(deploy);
    const e = (n) => ethers.parseEther(n);
    expect(await token.totalSupply()).to.equal(e("66000000"));
    expect(await token.balanceOf(await staking.getAddress())).to.equal(e("23760000"));
    expect(await token.balanceOf(lp.address)).to.equal(e("2640000"));
    expect(await token.balanceOf(community.address)).to.equal(e("39600000"));
  });
});

describe("ApeStaking", () => {
  async function staked() {
    const f = await deploy();
    const { nft, staking, alice, bob, pass, later } = f;
    await nft.connect(alice).mint(3, { value: 3n * UNIT }); // ids 1,2,3
    const dl = await later();
    await nft.connect(bob).mintWithPass(1, dl, await pass(bob.address, dl)); // id 4, free
    await nft.connect(alice).setApprovalForAll(await staking.getAddress(), true);
    await nft.connect(bob).setApprovalForAll(await staking.getAddress(), true);
    return f;
  }

  it("streams the pool over the duration, split per ape", async () => {
    const { staking, token, alice, bob } = await loadFixture(staked);
    await staking.start(YEAR);
    const rate = await staking.rewardRate();
    await staking.connect(alice).stake([1, 2, 3]);
    await staking.connect(bob).stake([4]);
    await time.increase(Number(DAY));
    const a = await staking.earned(alice.address);
    const b = await staking.earned(bob.address);
    // alice has 3 of 4 apes: ~3x bob
    expect(a / b).to.equal(3n);
    // total ≈ rate * 1 day (a couple of seconds of slack for block times)
    expect(a + b).to.be.closeTo(rate * DAY, rate * 3n);
    await staking.connect(alice).claim();
    expect(await token.balanceOf(alice.address)).to.be.gt(0);
  });

  it("unstake returns apes and pays rewards; others can't unstake yours", async () => {
    const { staking, nft, token, alice, bob } = await loadFixture(staked);
    await staking.start(YEAR);
    await staking.connect(alice).stake([1, 2]);
    expect(await nft.ownerOf(1)).to.equal(await staking.getAddress());
    expect(await staking.stakedOf(alice.address)).to.deep.equal([1n, 2n]);
    await expect(staking.connect(bob).unstake([1])).to.be.revertedWithCustomError(staking, "NotStaker");
    await time.increase(1000);
    await staking.connect(alice).unstake([1]);
    expect(await nft.ownerOf(1)).to.equal(alice.address);
    expect(await staking.stakedOf(alice.address)).to.deep.equal([2n]);
    expect(await token.balanceOf(alice.address)).to.be.gt(0);
  });

  it("can't stake someone else's ape", async () => {
    const { staking, bob } = await loadFixture(staked);
    await expect(staking.connect(bob).stake([1])).to.be.reverted;
  });

  it("never pays out more than the pool, and sweeps only unearned leftovers", async () => {
    const { staking, token, alice, bob, community } = await loadFixture(staked);
    const pool = await token.balanceOf(await staking.getAddress());
    await staking.start(100n * DAY);
    await time.increase(Number(10n * DAY)); // nobody staked: 10% unearned
    await staking.connect(alice).stake([1, 2, 3]);
    await staking.connect(bob).stake([4]);
    await time.increase(Number(200n * DAY));
    await expect(staking.sweepLeftover(community.address)).to.not.be.reverted;
    await staking.connect(alice).unstake([1, 2, 3]);
    await staking.connect(bob).claim();
    const paid = (await token.balanceOf(alice.address)) + (await token.balanceOf(bob.address));
    const swept = (await token.balanceOf(community.address)) - ethers.parseEther("39600000");
    expect(paid + swept).to.be.lte(pool);
    expect(swept).to.be.closeTo(pool / 10n, pool / 1000n);
    expect(paid).to.be.closeTo((pool * 9n) / 10n, pool / 1000n);
  });

  it("guards setup", async () => {
    const { staking, alice } = await loadFixture(staked);
    await expect(staking.setRewardToken(alice.address)).to.be.revertedWithCustomError(staking, "AlreadySet");
    await expect(staking.connect(alice).start(YEAR)).to.be.revertedWithCustomError(staking, "OwnableUnauthorizedAccount");
    await staking.start(YEAR);
    await expect(staking.start(YEAR)).to.be.revertedWithCustomError(staking, "AlreadyStarted");
    await expect(staking.sweepLeftover(alice.address)).to.be.revertedWithCustomError(staking, "StillRunning");
  });

  it("rejects plain safeTransfer into the staking contract", async () => {
    const { staking, nft, alice } = await loadFixture(staked);
    await expect(
      nft.connect(alice)["safeTransferFrom(address,address,uint256)"](alice.address, await staking.getAddress(), 1)
    ).to.be.reverted;
  });
});
