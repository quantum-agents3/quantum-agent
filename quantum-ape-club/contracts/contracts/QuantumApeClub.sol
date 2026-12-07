// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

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
///         Up to 6 per wallet. Each wallet's first ape is free; the rest cost
///         $0.10 each, paid in ETH at the Chainlink ETH/USD price.
contract QuantumApeClub is ERC721, ERC2981, Ownable2Step, ReentrancyGuard {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 1997;
    uint256 public constant MAX_PER_WALLET = 6;
    uint256 public constant FREE_PER_WALLET = 1;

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

    string private _baseTokenURI;
    string private _unrevealedURI;

    event MintOpenSet(bool open);
    event PriceFeedSet(address feed, uint256 maxAge);
    event FallbackPriceSet(uint256 priceWei);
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

    constructor(
        address initialOwner,
        address feed,
        uint256 fallbackWei,
        string memory unrevealedURI,
        address royaltyReceiver
    ) ERC721("Quantum Ape Club", "QAPE") Ownable(initialOwner) {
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

    /// @notice How many of `quantity` mints by `wallet` would be paid.
    function paidCount(address wallet, uint256 quantity) public view returns (uint256) {
        uint256 already = mintedBy[wallet];
        uint256 freeLeft = already >= FREE_PER_WALLET ? 0 : FREE_PER_WALLET - already;
        return quantity > freeLeft ? quantity - freeLeft : 0;
    }

    /// @notice Total cost in wei for `wallet` to mint `quantity` now.
    function quote(address wallet, uint256 quantity) public view returns (uint256) {
        uint256 paid = paidCount(wallet, quantity);
        return paid == 0 ? 0 : paid * unitPriceWei();
    }

    /// @notice Mint `quantity` apes. Send at least `quote(msg.sender, quantity)`;
    ///         anything above it is refunded in the same transaction.
    function mint(uint256 quantity) external payable nonReentrant {
        if (!mintOpen) revert MintClosed();
        // One free ape per wallet: block contracts so the free mint can't be
        // farmed through throwaway contracts in a single transaction.
        if (msg.sender != tx.origin) revert NoContracts();
        if (quantity == 0) revert ZeroQuantity();
        if (totalMinted + quantity > MAX_SUPPLY) revert SoldOut();
        if (mintedBy[msg.sender] + quantity > MAX_PER_WALLET) revert WalletLimit();

        uint256 cost = quote(msg.sender, quantity);
        if (msg.value < cost) revert WrongPayment(cost);

        mintedBy[msg.sender] += quantity;
        uint256 next = totalMinted;
        totalMinted = next + quantity;
        for (uint256 i = 1; i <= quantity; ++i) {
            _safeMint(msg.sender, next + i); // token ids 1..1997
        }

        if (msg.value > cost) {
            (bool ok,) = payable(msg.sender).call{value: msg.value - cost}("");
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
