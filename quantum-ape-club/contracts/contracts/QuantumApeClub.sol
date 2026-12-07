// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @notice Chainlink AggregatorV3Interface (the part this contract reads).
interface IPriceFeed {
    function decimals() external view returns (uint8);
    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
}

/// @title Quantum Ape Club
/// @notice 1997 animated pixel apes on Robinhood Chain.
///         Up to 6 per wallet at $0.10 each, paid in ETH at the Chainlink ETH/USD
///         price. One free ape per wallet for wallets holding a mint pass: a
///         signature from `passSigner`, issued off-chain to wallets that pass the
///         anti-bot checks (wallet age and Ethereum mainnet history).
contract QuantumApeClub is ERC721, ERC2981, Ownable2Step, ReentrancyGuard, EIP712 {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 1997;
    uint256 public constant MAX_PER_WALLET = 6;

    /// @notice Price of one paid mint in USD, 18 decimals ($0.10).
    uint256 public constant MINT_PRICE_USD = 0.1e18;

    /// @notice Chainlink ETH/USD feed. When unset, `fallbackPriceWei` is used.
    IPriceFeed public priceFeed;
    /// @notice Oldest feed answer accepted, in seconds.
    uint256 public maxPriceAge = 1 hours;
    /// @notice Fixed price per paid mint in wei, used only while no feed is set.
    uint256 public fallbackPriceWei;

    bool public mintOpen;
    bool public revealed;
    bool public metadataFrozen;

    /// @notice Shuffle set once at first reveal: token `id` shows art
    ///         `((id - 1 + revealOffset) % MAX_SUPPLY) + 1`. The art is public and
    ///         deterministic, so this stops anyone timing mints to snipe rare apes.
    uint256 public revealOffset;

    uint256 public totalMinted;
    mapping(address => uint256) public mintedBy;

    /// @notice Signs free-mint passes. address(0) turns free mints off.
    address public passSigner;
    /// @notice Wallets that already used their free mint.
    mapping(address => bool) public freeClaimed;
    /// @notice While true, apes can only move to or from an exempt address (the
    ///         staking vault), so they can be minted and staked but not traded.
    bool public transfersPaused = true;
    /// @notice Once set, transfers can never be paused again.
    bool public transfersOpenForever;
    mapping(address => bool) public transferExempt;

    bytes32 private constant PASS_TYPEHASH = keccak256("FreeMintPass(address wallet,uint256 deadline)");

    string private _baseTokenURI;
    string private _unrevealedURI;

    event MintOpenSet(bool open);
    event PriceFeedSet(address feed, uint256 maxAge);
    event FallbackPriceSet(uint256 priceWei);
    event PassSignerSet(address signer);
    event FreeClaimed(address indexed wallet);
    event TransfersPaused(bool paused);
    event TransfersOpenForever();
    event TransferExemptSet(address indexed account, bool exempt);
    event Revealed(string baseURI);
    event MetadataFrozen();
    /// @dev EIP-4906: tells marketplaces to refresh metadata.
    event BatchMetadataUpdate(uint256 fromTokenId, uint256 toTokenId);

    error MintClosed();
    error ZeroQuantity();
    error SoldOut();
    error WalletLimit();
    error WrongPayment(uint256 required);
    error BadPrice();
    error StalePrice();
    error Frozen();
    error TransferFailed();
    error NoContracts();
    error NotRevealed();
    error FreeMintsOff();
    error AlreadyClaimed();
    error PassExpired();
    error BadPass();
    error TransfersArePaused();
    error OpenForever();

    constructor(
        address initialOwner,
        address feed,
        uint256 fallbackWei,
        string memory unrevealedURI,
        address royaltyReceiver
    ) ERC721("Quantum Ape Club", "QAPE") Ownable(initialOwner) EIP712("Quantum Ape Club", "1") {
        priceFeed = IPriceFeed(feed);
        fallbackPriceWei = fallbackWei;
        _unrevealedURI = unrevealedURI;
        _setDefaultRoyalty(royaltyReceiver, 500); // 5%
    }

    // ---------------------------------------------------------------- mint

    /// @notice Price of one paid mint in wei right now.
    function unitPriceWei() public view returns (uint256) {
        if (address(priceFeed) == address(0)) {
            if (fallbackPriceWei == 0) revert BadPrice();
            return fallbackPriceWei;
        }
        (, int256 answer,, uint256 updatedAt,) = priceFeed.latestRoundData();
        if (answer <= 0) revert BadPrice();
        if (updatedAt == 0 || block.timestamp - updatedAt > maxPriceAge) revert StalePrice();
        // wei = usd(1e18) * 10^feedDecimals / answer, rounded up so the
        // contract never undercharges by a wei.
        uint256 num = MINT_PRICE_USD * (10 ** priceFeed.decimals());
        return (num + uint256(answer) - 1) / uint256(answer);
    }

    /// @notice Total cost in wei for `quantity` paid mints now.
    function quote(uint256 quantity) public view returns (uint256) {
        return quantity * unitPriceWei();
    }

    /// @notice Cost in wei of `mintWithPass(quantity, ...)`: the first ape is free.
    function quoteWithPass(uint256 quantity) external view returns (uint256) {
        return quantity <= 1 ? 0 : quote(quantity - 1);
    }

    /// @notice Paid mint, open to any wallet. Send at least `quote(quantity)`;
    ///         anything above it is refunded in the same transaction.
    function mint(uint256 quantity) external payable nonReentrant {
        _mintFor(msg.sender, quantity, quote(quantity));
    }

    /// @notice Claim this wallet's free ape, plus `quantity - 1` paid ones, with a
    ///         mint pass signed by `passSigner` for (msg.sender, deadline).
    function mintWithPass(uint256 quantity, uint256 deadline, bytes calldata signature)
        external
        payable
        nonReentrant
    {
        if (passSigner == address(0)) revert FreeMintsOff();
        if (freeClaimed[msg.sender]) revert AlreadyClaimed();
        if (block.timestamp > deadline) revert PassExpired();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(PASS_TYPEHASH, msg.sender, deadline)));
        if (ECDSA.recover(digest, signature) != passSigner) revert BadPass();
        if (quantity == 0) revert ZeroQuantity();
        freeClaimed[msg.sender] = true;
        emit FreeClaimed(msg.sender);
        _mintFor(msg.sender, quantity, quote(quantity - 1));
    }

    function _mintFor(address to, uint256 quantity, uint256 cost) private {
        if (!mintOpen) revert MintClosed();
        // block contracts so mints can't be farmed through throwaway contracts
        if (to != tx.origin) revert NoContracts();
        if (quantity == 0) revert ZeroQuantity();
        if (totalMinted + quantity > MAX_SUPPLY) revert SoldOut();
        if (mintedBy[to] + quantity > MAX_PER_WALLET) revert WalletLimit();
        if (msg.value < cost) revert WrongPayment(cost);

        mintedBy[to] += quantity;
        uint256 next = totalMinted;
        totalMinted = next + quantity;
        for (uint256 i = 1; i <= quantity; ++i) {
            _safeMint(to, next + i); // token ids 1..1997
        }

        if (msg.value > cost) {
            (bool ok,) = payable(to).call{value: msg.value - cost}("");
            if (!ok) revert TransferFailed();
        }
    }

    /// @notice Mint reserve apes to `to` (team, giveaways). Counts toward supply only.
    function ownerMint(address to, uint256 quantity) external onlyOwner {
        if (quantity == 0) revert ZeroQuantity();
        if (totalMinted + quantity > MAX_SUPPLY) revert SoldOut();
        uint256 next = totalMinted;
        totalMinted = next + quantity;
        for (uint256 i = 1; i <= quantity; ++i) {
            _safeMint(to, next + i);
        }
    }

    // ---------------------------------------------------------------- views

    function totalSupply() external view returns (uint256) {
        return totalMinted;
    }

    /// @notice Token ids held by `wallet`. Loops over the supply: for off-chain use.
    function tokensOfOwner(address wallet) external view returns (uint256[] memory ids) {
        uint256 n = balanceOf(wallet);
        ids = new uint256[](n);
        uint256 found;
        for (uint256 id = 1; id <= totalMinted && found < n; ++id) {
            if (_ownerOf(id) == wallet) ids[found++] = id;
        }
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (!revealed) return _unrevealedURI;
        return string.concat(_baseTokenURI, tokenId.toString(), ".json");
    }

    /// @dev Every mint, transfer and burn passes through here.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (transfersPaused) {
            address from = _ownerOf(tokenId);
            if (from != address(0) && !transferExempt[from] && !transferExempt[to]) revert TransfersArePaused();
        }
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 id) public view override(ERC721, ERC2981) returns (bool) {
        return id == bytes4(0x49064906) || super.supportsInterface(id);
    }

    // ---------------------------------------------------------------- admin

    function setMintOpen(bool open) external onlyOwner {
        mintOpen = open;
        emit MintOpenSet(open);
    }

    /// @notice Set the Chainlink ETH/USD feed, or address(0) to use the fixed price.
    function setPriceFeed(address feed, uint256 maxAge) external onlyOwner {
        priceFeed = IPriceFeed(feed);
        maxPriceAge = maxAge;
        emit PriceFeedSet(feed, maxAge);
    }

    /// @notice Pause or resume wallet-to-wallet transfers (trading).
    function setTransfersPaused(bool paused) external onlyOwner {
        if (paused && transfersOpenForever) revert OpenForever();
        transfersPaused = paused;
        emit TransfersPaused(paused);
    }

    /// @notice Resume transfers and give up the power to pause them again.
    function openTransfersForever() external onlyOwner {
        transfersPaused = false;
        transfersOpenForever = true;
        emit TransfersPaused(false);
        emit TransfersOpenForever();
    }

    /// @notice Addresses apes may move to or from while transfers are paused (the staking vault).
    function setTransferExempt(address account, bool exempt) external onlyOwner {
        transferExempt[account] = exempt;
        emit TransferExemptSet(account, exempt);
    }

    /// @notice Set who signs free-mint passes; address(0) turns free mints off.
    function setPassSigner(address signer) external onlyOwner {
        passSigner = signer;
        emit PassSignerSet(signer);
    }

    function setFallbackPrice(uint256 priceWei) external onlyOwner {
        fallbackPriceWei = priceWei;
        emit FallbackPriceSet(priceWei);
    }

    function setUnrevealedURI(string calldata uri) external onlyOwner {
        if (metadataFrozen) revert Frozen();
        _unrevealedURI = uri;
        emit BatchMetadataUpdate(1, MAX_SUPPLY);
    }

    /// @notice Reveal (or move) metadata to `baseURI` + id + ".json".
    ///         The first call fixes `revealOffset`; build metadata with it afterwards.
    function reveal(string calldata baseURI) external onlyOwner {
        if (metadataFrozen) revert Frozen();
        if (!revealed) {
            revealOffset = uint256(keccak256(abi.encode(blockhash(block.number - 1), block.timestamp, totalMinted)))
                % MAX_SUPPLY;
            revealed = true;
        }
        _baseTokenURI = baseURI;
        emit Revealed(baseURI);
        emit BatchMetadataUpdate(1, MAX_SUPPLY);
    }

    /// @notice Lock metadata forever. Do this once art is on IPFS.
    function freezeMetadata() external onlyOwner {
        if (!revealed) revert NotRevealed();
        metadataFrozen = true;
        emit MetadataFrozen();
    }

    function setRoyalty(address receiver, uint96 bps) external onlyOwner {
        _setDefaultRoyalty(receiver, bps);
    }

    function withdraw(address payable to) external onlyOwner nonReentrant {
        (bool ok,) = to.call{value: address(this).balance}("");
        if (!ok) revert TransferFailed();
    }
}
