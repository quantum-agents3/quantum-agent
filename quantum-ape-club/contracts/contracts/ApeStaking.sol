// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Quantum Ape Club staking
/// @notice Stake apes, farm $QAPE. The staking pool (36% of supply) streams out
///         at a fixed rate over `duration`, split equally between every staked ape.
///         Fewer apes staked means more $QAPE per ape.
contract ApeStaking is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC721 public immutable apes;
    IERC20 public rewardToken;

    uint256 public rewardRate; // $QAPE wei per second, for the whole pool
    uint256 public periodFinish;
    uint256 public lastUpdate;
    uint256 public rewardPerApeStored; // scaled by 1e18

    uint256 public totalStaked;
    uint256 public totalAccrued; // rewards assigned to stakers so far
    uint256 public totalClaimed;

    mapping(uint256 => address) public stakerOf;
    mapping(address => uint256[]) private _staked;
    mapping(uint256 => uint256) private _indexOf;
    mapping(address => uint256) public userRewardPerApePaid;
    mapping(address => uint256) public rewards;

    event RewardTokenSet(address token);
    event Started(uint256 amount, uint256 duration, uint256 finish);
    event Staked(address indexed user, uint256[] ids);
    event Unstaked(address indexed user, uint256[] ids);
    event Claimed(address indexed user, uint256 amount);
    event LeftoverSwept(address to, uint256 amount);

    error AlreadySet();
    error NotSet();
    error AlreadyStarted();
    error NothingToDistribute();
    error NotStarted();
    error NotStaker();
    error NoIds();
    error StillRunning();
    error UseStake();

    constructor(address apes_, address initialOwner) Ownable(initialOwner) {
        apes = IERC721(apes_);
    }

    // ---------------------------------------------------------------- setup

    /// @notice One-time: set $QAPE. The token mints the staking share here at deploy.
    function setRewardToken(address token) external onlyOwner {
        if (address(rewardToken) != address(0)) revert AlreadySet();
        rewardToken = IERC20(token);
        emit RewardTokenSet(token);
    }

    /// @notice One-time: start streaming this contract's whole $QAPE balance over `duration` seconds.
    function start(uint256 duration) external onlyOwner {
        if (address(rewardToken) == address(0)) revert NotSet();
        if (periodFinish != 0) revert AlreadyStarted();
        uint256 amount = rewardToken.balanceOf(address(this));
        if (amount == 0 || duration == 0) revert NothingToDistribute();
        rewardRate = amount / duration;
        if (rewardRate == 0) revert NothingToDistribute();
        lastUpdate = block.timestamp;
        periodFinish = block.timestamp + duration;
        emit Started(amount, duration, periodFinish);
    }

    // ---------------------------------------------------------------- accounting

    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    function rewardPerApe() public view returns (uint256) {
        if (totalStaked == 0 || periodFinish == 0) return rewardPerApeStored;
        return rewardPerApeStored + ((lastTimeRewardApplicable() - lastUpdate) * rewardRate * 1e18) / totalStaked;
    }

    function earned(address user) public view returns (uint256) {
        return rewards[user] + (_staked[user].length * (rewardPerApe() - userRewardPerApePaid[user])) / 1e18;
    }

    /// @notice $QAPE one staked ape earns per day at the current stake count.
    function dailyPerApe() external view returns (uint256) {
        if (block.timestamp >= periodFinish) return 0;
        return (rewardRate * 1 days) / (totalStaked == 0 ? 1 : totalStaked);
    }

    function _update(address user) private {
        uint256 rpa = rewardPerApe();
        if (totalStaked > 0) {
            totalAccrued += ((rpa - rewardPerApeStored) * totalStaked) / 1e18;
        }
        rewardPerApeStored = rpa;
        if (periodFinish != 0) lastUpdate = lastTimeRewardApplicable();
        if (user != address(0)) {
            rewards[user] = earned(user);
            userRewardPerApePaid[user] = rpa;
        }
    }

    // ---------------------------------------------------------------- user actions

    /// @notice Stake apes. Call `setApprovalForAll(staking, true)` on the NFT first.
    function stake(uint256[] calldata ids) external nonReentrant {
        if (ids.length == 0) revert NoIds();
        _update(msg.sender);
        for (uint256 i; i < ids.length; ++i) {
            uint256 id = ids[i];
            apes.transferFrom(msg.sender, address(this), id); // reverts unless caller owns it
            stakerOf[id] = msg.sender;
            _indexOf[id] = _staked[msg.sender].length;
            _staked[msg.sender].push(id);
        }
        totalStaked += ids.length;
        emit Staked(msg.sender, ids);
    }

    /// @notice Unstake apes and claim everything earned.
    function unstake(uint256[] calldata ids) external nonReentrant {
        if (ids.length == 0) revert NoIds();
        _update(msg.sender);
        for (uint256 i; i < ids.length; ++i) {
            uint256 id = ids[i];
            if (stakerOf[id] != msg.sender) revert NotStaker();
            _remove(msg.sender, id);
            delete stakerOf[id];
            apes.transferFrom(address(this), msg.sender, id);
        }
        totalStaked -= ids.length;
        emit Unstaked(msg.sender, ids);
        _claim(msg.sender);
    }

    function claim() external nonReentrant {
        _update(msg.sender);
        _claim(msg.sender);
    }

    function _claim(address user) private {
        uint256 amount = rewards[user];
        if (amount == 0) return;
        rewards[user] = 0;
        totalClaimed += amount;
        rewardToken.safeTransfer(user, amount);
        emit Claimed(user, amount);
    }

    function _remove(address user, uint256 id) private {
        uint256[] storage list = _staked[user];
        uint256 i = _indexOf[id];
        uint256 last = list[list.length - 1];
        list[i] = last;
        _indexOf[last] = i;
        list.pop();
        delete _indexOf[id];
    }

    // ---------------------------------------------------------------- views

    function stakedOf(address user) external view returns (uint256[] memory) {
        return _staked[user];
    }

    // ---------------------------------------------------------------- admin

    /// @notice After the period ends, send $QAPE nobody earned (time when no ape
    ///         was staked) to `to`. Rewards stakers earned stay claimable.
    function sweepLeftover(address to) external onlyOwner {
        if (periodFinish == 0) revert NotStarted();
        if (block.timestamp < periodFinish) revert StillRunning();
        _update(address(0));
        uint256 owed = totalAccrued - totalClaimed;
        uint256 bal = rewardToken.balanceOf(address(this));
        uint256 amount = bal > owed ? bal - owed : 0;
        if (amount > 0) rewardToken.safeTransfer(to, amount);
        emit LeftoverSwept(to, amount);
    }

    /// @notice Apes sent here by plain transfer would be stuck; `stake` uses transferFrom.
    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        revert UseStake();
    }
}
