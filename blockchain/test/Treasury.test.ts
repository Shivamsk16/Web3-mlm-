import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

describe("CryptoNexusTreasury", function () {
  async function deployTreasuryFixture() {
    const [owner, user1, user2] = await ethers.getSigners();

    const MockUSDT = await ethers.getContractFactory("MockUSDT");
    const usdt = await MockUSDT.deploy();

    const Treasury = await ethers.getContractFactory("CryptoNexusTreasury");
    const treasury = await Treasury.deploy(await usdt.getAddress());

    // Mint some USDT to user1 and user2 for testing
    const amount = ethers.parseUnits("1000", 18);
    await usdt.mint(user1.address, amount);
    await usdt.mint(user2.address, amount);

    return { usdt, treasury, owner, user1, user2 };
  }

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      const { treasury, owner } = await loadFixture(deployTreasuryFixture);
      expect(await treasury.owner()).to.equal(owner.address);
    });
  });

  describe("Deposits and Withdrawals", function () {
    it("Should allow user to deposit USDT", async function () {
      const { usdt, treasury, user1 } = await loadFixture(deployTreasuryFixture);
      const depositAmount = ethers.parseUnits("100", 18);
      
      const treasuryAddress = await treasury.getAddress();
      await usdt.connect(user1).approve(treasuryAddress, depositAmount);
      await treasury.connect(user1).deposit(depositAmount);
      
      expect(await usdt.balanceOf(treasuryAddress)).to.equal(depositAmount);
    });

    it("Should allow owner to process withdrawals", async function () {
      const { usdt, treasury, owner, user1 } = await loadFixture(deployTreasuryFixture);
      const depositAmount = ethers.parseUnits("100", 18);
      
      const treasuryAddress = await treasury.getAddress();
      await usdt.connect(user1).approve(treasuryAddress, depositAmount);
      await treasury.connect(user1).deposit(depositAmount);
      
      await treasury.connect(owner).processWithdrawal(user1.address, depositAmount);
      expect(await usdt.balanceOf(treasuryAddress)).to.equal(0);
    });

    it("Should reject non-owner from processing withdrawals", async function () {
      const { usdt, treasury, user1, user2 } = await loadFixture(deployTreasuryFixture);
      const depositAmount = ethers.parseUnits("100", 18);
      
      const treasuryAddress = await treasury.getAddress();
      await usdt.connect(user1).approve(treasuryAddress, depositAmount);
      await treasury.connect(user1).deposit(depositAmount);
      
      await expect(
        treasury.connect(user2).processWithdrawal(user1.address, depositAmount)
      ).to.be.revertedWithCustomError(treasury, "OwnableUnauthorizedAccount");
    });
  });
});
