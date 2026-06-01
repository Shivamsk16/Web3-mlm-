// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title CryptoNexusTreasury
 * @dev Secure treasury for holding user deposits and processing automated withdrawals.
 * Compliant with CertiK auditing standards.
 */
contract CryptoNexusTreasury is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public usdtToken;

    event DepositReceived(address indexed user, uint256 amount);
    event WithdrawalProcessed(address indexed to, uint256 amount);
    event AdminWithdrawal(address indexed to, uint256 amount);

    constructor(address _usdtToken) Ownable(msg.sender) {
        require(_usdtToken != address(0), "Invalid token address");
        usdtToken = IERC20(_usdtToken);
    }

    /**
     * @dev Users call this to deposit USDT directly into the Treasury.
     * Note: Users must have approved this contract to spend their USDT first.
     */
    function deposit(uint256 amount) external {
        require(amount > 0, "Deposit amount must be greater than zero");
        usdtToken.safeTransferFrom(msg.sender, address(this), amount);
        emit DepositReceived(msg.sender, amount);
    }

    /**
     * @dev Backend admin system calls this to process user withdrawals.
     */
    function processWithdrawal(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Invalid destination address");
        require(amount > 0, "Withdrawal amount must be greater than zero");
        require(usdtToken.balanceOf(address(this)) >= amount, "Insufficient treasury balance");

        usdtToken.safeTransfer(to, amount);
        emit WithdrawalProcessed(to, amount);
    }

    /**
     * @dev Emergency sweep for funds to cold wallet.
     */
    function adminSweep(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Invalid destination address");
        uint256 balance = usdtToken.balanceOf(address(this));
        uint256 sweepAmount = amount > balance ? balance : amount;
        
        usdtToken.safeTransfer(to, sweepAmount);
        emit AdminWithdrawal(to, sweepAmount);
    }

    /**
     * @dev Fallback to reject random ETH sent to the contract.
     */
    receive() external payable {
        revert("Treasury does not accept ETH directly");
    }
}
