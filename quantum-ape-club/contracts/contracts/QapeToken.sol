// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title $QAPE
/// @notice Fixed supply of 66,000,000. Minted once at deploy, no mint function.
///         36% staking rewards, 4% liquidity, 60% community rewards.
contract QapeToken is ERC20, ERC20Permit {
    uint256 public constant TOTAL_SUPPLY = 66_000_000e18;
    uint256 public constant STAKING_SHARE = (TOTAL_SUPPLY * 36) / 100; // 23,760,000
    uint256 public constant LP_SHARE = (TOTAL_SUPPLY * 4) / 100; //  2,640,000
    uint256 public constant COMMUNITY_SHARE = TOTAL_SUPPLY - STAKING_SHARE - LP_SHARE; // 39,600,000

    error ZeroAddress();

    constructor(address stakingPool, address lpWallet, address communityWallet)
        ERC20("Quantum Ape Club", "QAPE")
        ERC20Permit("Quantum Ape Club")
    {
        if (stakingPool == address(0) || lpWallet == address(0) || communityWallet == address(0)) {
            revert ZeroAddress();
        }
        _mint(stakingPool, STAKING_SHARE);
        _mint(lpWallet, LP_SHARE);
        _mint(communityWallet, COMMUNITY_SHARE);
    }
}
