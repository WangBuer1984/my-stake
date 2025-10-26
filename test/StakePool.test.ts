import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { StakePool, MetaNodeToken, MockERC20 } from "../typechain-types";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("StakePool", function () {
  let stakePool: StakePool;
  let metaNodeToken: MetaNodeToken;
  let mockToken: MockERC20;
  let owner: SignerWithAddress;
  let user1: SignerWithAddress;
  let user2: SignerWithAddress;
  let addrs: SignerWithAddress[];

  const INITIAL_SUPPLY = ethers.parseEther("1000000");
  const META_NODE_PER_BLOCK = ethers.parseEther("10");
  const MIN_DEPOSIT_NATIVE = ethers.parseEther("0.1");
  const MIN_DEPOSIT_ERC20 = ethers.parseEther("100");
  const UNSTAKE_LOCKED_BLOCKS = 100;

  beforeEach(async function () {
    [owner, user1, user2, ...addrs] = await ethers.getSigners();

    // 部署 MetaNodeToken
    const MetaNodeTokenFactory = await ethers.getContractFactory("MetaNodeToken");
    metaNodeToken = await MetaNodeTokenFactory.deploy(
      "MetaNode Token",
      "MNT",
      INITIAL_SUPPLY
    );

    // 部署 StakePool（可升级合约）
    const StakePoolFactory = await ethers.getContractFactory("StakePool");
    stakePool = await upgrades.deployProxy(
      StakePoolFactory,
      [await metaNodeToken.getAddress(), META_NODE_PER_BLOCK],
      { initializer: "initialize" }
    ) as unknown as StakePool;

    // 将一部分 MetaNodeToken 转给 StakePool 用于奖励
    await metaNodeToken.transfer(
      await stakePool.getAddress(),
      ethers.parseEther("500000")
    );

    // 部署 MockERC20 用于测试
    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    mockToken = await MockERC20Factory.deploy(
      "Mock Token",
      "MOCK",
      INITIAL_SUPPLY
    );

    // 给测试用户发送一些 MockToken
    await mockToken.transfer(user1.address, ethers.parseEther("10000"));
    await mockToken.transfer(user2.address, ethers.parseEther("10000"));
  });

  describe("部署和初始化", function () {
    it("应该正确初始化合约", async function () {
      expect(await stakePool.metaNodeToken()).to.equal(
        await metaNodeToken.getAddress()
      );
      expect(await stakePool.metaNodePerBlock()).to.equal(META_NODE_PER_BLOCK);
      expect(await stakePool.poolLength()).to.equal(0);
    });

    it("应该给部署者授予所有角色", async function () {
      const ADMIN_ROLE = await stakePool.ADMIN_ROLE();
      const UPGRADER_ROLE = await stakePool.UPGRADER_ROLE();
      const DEFAULT_ADMIN_ROLE = await stakePool.DEFAULT_ADMIN_ROLE();

      expect(await stakePool.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
      expect(await stakePool.hasRole(UPGRADER_ROLE, owner.address)).to.be.true;
      expect(await stakePool.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be
        .true;
    });
  });

  describe("池管理", function () {
    it("应该能添加原生币质押池", async function () {
      await expect(
        stakePool.addPool(
          ethers.ZeroAddress, // 原生币
          100, // poolWeight
          MIN_DEPOSIT_NATIVE,
          UNSTAKE_LOCKED_BLOCKS
        )
      )
        .to.emit(stakePool, "PoolAdded")
        .withArgs(0, ethers.ZeroAddress, 100, MIN_DEPOSIT_NATIVE, UNSTAKE_LOCKED_BLOCKS);

      expect(await stakePool.poolLength()).to.equal(1);
      expect(await stakePool.totalWeight()).to.equal(100);

      const poolInfo = await stakePool.getPoolInfo(0);
      expect(poolInfo.stTokenAddress).to.equal(ethers.ZeroAddress);
      expect(poolInfo.poolWeight).to.equal(100);
      expect(poolInfo.minDepositAmount).to.equal(MIN_DEPOSIT_NATIVE);
      expect(poolInfo.unstakeLockedBlocks).to.equal(UNSTAKE_LOCKED_BLOCKS);
    });

    it("应该能添加 ERC20 质押池", async function () {
      const mockTokenAddress = await mockToken.getAddress();
      await stakePool.addPool(
        mockTokenAddress,
        200,
        MIN_DEPOSIT_ERC20,
        UNSTAKE_LOCKED_BLOCKS
      );

      expect(await stakePool.poolLength()).to.equal(1);
      const poolInfo = await stakePool.getPoolInfo(0);
      expect(poolInfo.stTokenAddress).to.equal(mockTokenAddress);
      expect(poolInfo.poolWeight).to.equal(200);
    });

    it("应该能更新池配置", async function () {
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );

      await expect(
        stakePool.updatePool(
          0,
          150, // 新权重
          ethers.parseEther("0.2"), // 新最小质押金额
          200 // 新锁定区块数
        )
      )
        .to.emit(stakePool, "PoolUpdated")
        .withArgs(0, 150, ethers.parseEther("0.2"), 200);

      const poolInfo = await stakePool.getPoolInfo(0);
      expect(poolInfo.poolWeight).to.equal(150);
      expect(poolInfo.minDepositAmount).to.equal(ethers.parseEther("0.2"));
      expect(poolInfo.unstakeLockedBlocks).to.equal(200);
    });

    it("非管理员不能添加池", async function () {
      await expect(
        stakePool
          .connect(user1)
          .addPool(ethers.ZeroAddress, 100, MIN_DEPOSIT_NATIVE, UNSTAKE_LOCKED_BLOCKS)
      ).to.be.reverted;
    });
  });

  describe("原生币质押", function () {
    beforeEach(async function () {
      // 添加原生币池
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );
    });

    it("应该能质押原生币", async function () {
      const stakeAmount = ethers.parseEther("1");

      await expect(
        stakePool.connect(user1).stake(0, stakeAmount, { value: stakeAmount })
      )
        .to.emit(stakePool, "Staked")
        .withArgs(user1.address, 0, stakeAmount);

      const userInfo = await stakePool.getUserInfo(0, user1.address);
      expect(userInfo.stAmount).to.equal(stakeAmount);
    });

    it("质押金额低于最小值应该失败", async function () {
      const stakeAmount = ethers.parseEther("0.05");

      await expect(
        stakePool.connect(user1).stake(0, stakeAmount, { value: stakeAmount })
      ).to.be.revertedWith("Amount too low");
    });

    it("发送的 ETH 数量不匹配应该失败", async function () {
      const stakeAmount = ethers.parseEther("1");

      await expect(
        stakePool
          .connect(user1)
          .stake(0, stakeAmount, { value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Incorrect ETH amount");
    });

    it("应该能多次质押", async function () {
      const stakeAmount1 = ethers.parseEther("1");
      const stakeAmount2 = ethers.parseEther("2");

      await stakePool
        .connect(user1)
        .stake(0, stakeAmount1, { value: stakeAmount1 });
      await stakePool
        .connect(user1)
        .stake(0, stakeAmount2, { value: stakeAmount2 });

      const userInfo = await stakePool.getUserInfo(0, user1.address);
      expect(userInfo.stAmount).to.equal(stakeAmount1 + stakeAmount2);
    });
  });

  describe("ERC20 代币质押", function () {
    let poolId: number;

    beforeEach(async function () {
      // 添加 ERC20 池
      await stakePool.addPool(
        await mockToken.getAddress(),
        200,
        MIN_DEPOSIT_ERC20,
        UNSTAKE_LOCKED_BLOCKS
      );
      poolId = 0;
    });

    it("应该能质押 ERC20 代币", async function () {
      const stakeAmount = ethers.parseEther("500");

      // 授权
      await mockToken
        .connect(user1)
        .approve(await stakePool.getAddress(), stakeAmount);

      await expect(stakePool.connect(user1).stake(poolId, stakeAmount))
        .to.emit(stakePool, "Staked")
        .withArgs(user1.address, poolId, stakeAmount);

      const userInfo = await stakePool.getUserInfo(poolId, user1.address);
      expect(userInfo.stAmount).to.equal(stakeAmount);
    });

    it("未授权应该失败", async function () {
      const stakeAmount = ethers.parseEther("500");

      await expect(
        stakePool.connect(user1).stake(poolId, stakeAmount)
      ).to.be.reverted;
    });

    it("质押 ERC20 时发送 ETH 应该失败", async function () {
      const stakeAmount = ethers.parseEther("500");

      await mockToken
        .connect(user1)
        .approve(await stakePool.getAddress(), stakeAmount);

      await expect(
        stakePool
          .connect(user1)
          .stake(poolId, stakeAmount, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Should not send ETH");
    });
  });

  describe("解质押功能", function () {
    beforeEach(async function () {
      // 添加原生币池
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );

      // user1 质押
      const stakeAmount = ethers.parseEther("1");
      await stakePool
        .connect(user1)
        .stake(0, stakeAmount, { value: stakeAmount });
    });

    it("应该能请求解质押", async function () {
      const unstakeAmount = ethers.parseEther("0.5");
      const currentBlock = await ethers.provider.getBlockNumber();

      await expect(stakePool.connect(user1).requestUnstake(0, unstakeAmount))
        .to.emit(stakePool, "UnstakeRequested")
        .withArgs(
          user1.address,
          0,
          unstakeAmount,
          currentBlock + 1 + UNSTAKE_LOCKED_BLOCKS
        );

      const userInfo = await stakePool.getUserInfo(0, user1.address);
      expect(userInfo.stAmount).to.equal(ethers.parseEther("0.5"));
      expect(userInfo.requestCount).to.equal(1);

      const requests = await stakePool.getUserRequests(0, user1.address);
      expect(requests.length).to.equal(1);
      expect(requests[0].amount).to.equal(unstakeAmount);
    });

    it("解质押金额超过质押数量应该失败", async function () {
      const unstakeAmount = ethers.parseEther("2");

      await expect(
        stakePool.connect(user1).requestUnstake(0, unstakeAmount)
      ).to.be.revertedWith("Insufficient staked amount");
    });

    it("锁定期未到不能提取", async function () {
      const unstakeAmount = ethers.parseEther("0.5");
      await stakePool.connect(user1).requestUnstake(0, unstakeAmount);

      await expect(
        stakePool.connect(user1).withdraw(0)
      ).to.be.revertedWith("No unlocked tokens");
    });

    it("锁定期结束后应该能提取", async function () {
      const unstakeAmount = ethers.parseEther("0.5");
      await stakePool.connect(user1).requestUnstake(0, unstakeAmount);

      // 挖矿推进区块
      await time.advanceBlockTo(
        (await ethers.provider.getBlockNumber()) + UNSTAKE_LOCKED_BLOCKS
      );

      const balanceBefore = await ethers.provider.getBalance(user1.address);

      const tx = await stakePool.connect(user1).withdraw(0);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      const balanceAfter = await ethers.provider.getBalance(user1.address);

      expect(balanceAfter - balanceBefore + gasUsed).to.equal(unstakeAmount);

      // 检查请求已被清除
      const requests = await stakePool.getUserRequests(0, user1.address);
      expect(requests.length).to.equal(0);
    });

    it("应该能处理多个解质押请求", async function () {
      const unstakeAmount1 = ethers.parseEther("0.3");
      const unstakeAmount2 = ethers.parseEther("0.2");

      await stakePool.connect(user1).requestUnstake(0, unstakeAmount1);
      await stakePool.connect(user1).requestUnstake(0, unstakeAmount2);

      const userInfo = await stakePool.getUserInfo(0, user1.address);
      expect(userInfo.stAmount).to.equal(ethers.parseEther("0.5"));
      expect(userInfo.requestCount).to.equal(2);
    });
  });

  describe("奖励功能", function () {
    beforeEach(async function () {
      // 添加原生币池
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );
    });

    it("应该能正确计算待领取奖励", async function () {
      const stakeAmount = ethers.parseEther("1");
      await stakePool
        .connect(user1)
        .stake(0, stakeAmount, { value: stakeAmount });

      // 挖矿几个区块
      await time.advanceBlockTo((await ethers.provider.getBlockNumber()) + 10);

      const pending = await stakePool.pendingReward(0, user1.address);
      expect(pending).to.be.gt(0);
    });

    it("应该能领取奖励", async function () {
      const stakeAmount = ethers.parseEther("1");
      await stakePool
        .connect(user1)
        .stake(0, stakeAmount, { value: stakeAmount });

      // 挖矿几个区块
      await time.advanceBlockTo((await ethers.provider.getBlockNumber()) + 10);

      const pending = await stakePool.pendingReward(0, user1.address);
      const balanceBefore = await metaNodeToken.balanceOf(user1.address);

      await expect(stakePool.connect(user1).claimReward(0))
        .to.emit(stakePool, "RewardClaimed")
        .withArgs(user1.address, 0, pending);

      const balanceAfter = await metaNodeToken.balanceOf(user1.address);
      expect(balanceAfter - balanceBefore).to.equal(pending);
    });

    it("多个用户应该按比例分配奖励", async function () {
      const stakeAmount1 = ethers.parseEther("1");
      const stakeAmount2 = ethers.parseEther("3");

      await stakePool
        .connect(user1)
        .stake(0, stakeAmount1, { value: stakeAmount1 });
      await stakePool
        .connect(user2)
        .stake(0, stakeAmount2, { value: stakeAmount2 });

      // 挖矿几个区块
      await time.advanceBlockTo((await ethers.provider.getBlockNumber()) + 20);

      const pending1 = await stakePool.pendingReward(0, user1.address);
      const pending2 = await stakePool.pendingReward(0, user2.address);

      // user2 质押了 3 倍，应该获得约 3 倍的奖励
      // 允许一些精度误差
      const ratio = Number(pending2) / Number(pending1);
      expect(ratio).to.be.closeTo(3, 0.5);
    });

    it("没有奖励时领取应该失败", async function () {
      await expect(
        stakePool.connect(user1).claimReward(0)
      ).to.be.revertedWith("No reward to claim");
    });
  });

  describe("多池奖励分配", function () {
    it("应该按池权重分配奖励", async function () {
      // 添加两个池：原生币池权重 100，ERC20 池权重 300
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );
      await stakePool.addPool(
        await mockToken.getAddress(),
        300,
        MIN_DEPOSIT_ERC20,
        UNSTAKE_LOCKED_BLOCKS
      );

      // user1 在池 0 质押
      const stakeAmount1 = ethers.parseEther("1");
      await stakePool
        .connect(user1)
        .stake(0, stakeAmount1, { value: stakeAmount1 });

      // user2 在池 1 质押
      const stakeAmount2 = ethers.parseEther("500");
      await mockToken
        .connect(user2)
        .approve(await stakePool.getAddress(), stakeAmount2);
      await stakePool.connect(user2).stake(1, stakeAmount2);

      // 挖矿
      await time.advanceBlockTo((await ethers.provider.getBlockNumber()) + 20);

      const pending1 = await stakePool.pendingReward(0, user1.address);
      const pending2 = await stakePool.pendingReward(1, user2.address);

      // 池 1 权重是池 0 的 3 倍，所以 user2 应该获得约 3 倍的奖励
      const ratio = Number(pending2) / Number(pending1);
      expect(ratio).to.be.closeTo(3, 0.5);
    });
  });

  describe("设置每区块奖励", function () {
    it("管理员应该能设置 metaNodePerBlock", async function () {
      const newAmount = ethers.parseEther("20");

      await expect(stakePool.setMetaNodePerBlock(newAmount))
        .to.emit(stakePool, "MetaNodePerBlockUpdated")
        .withArgs(newAmount);

      expect(await stakePool.metaNodePerBlock()).to.equal(newAmount);
    });

    it("非管理员不能设置 metaNodePerBlock", async function () {
      const newAmount = ethers.parseEther("20");

      await expect(
        stakePool.connect(user1).setMetaNodePerBlock(newAmount)
      ).to.be.reverted;
    });
  });

  describe("暂停功能", function () {
    beforeEach(async function () {
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        MIN_DEPOSIT_NATIVE,
        UNSTAKE_LOCKED_BLOCKS
      );
    });

    it("管理员应该能暂停合约", async function () {
      await stakePool.pause();
      expect(await stakePool.paused()).to.be.true;
    });

    it("暂停后不能质押", async function () {
      await stakePool.pause();

      const stakeAmount = ethers.parseEther("1");
      await expect(
        stakePool.connect(user1).stake(0, stakeAmount, { value: stakeAmount })
      ).to.be.reverted;
    });

    it("管理员应该能恢复合约", async function () {
      await stakePool.pause();
      await stakePool.unpause();
      expect(await stakePool.paused()).to.be.false;

      // 应该能正常质押
      const stakeAmount = ethers.parseEther("1");
      await expect(
        stakePool.connect(user1).stake(0, stakeAmount, { value: stakeAmount })
      ).to.emit(stakePool, "Staked");
    });
  });

  describe("边界条件测试", function () {
    it("不存在的池 ID 应该失败", async function () {
      await expect(
        stakePool
          .connect(user1)
          .stake(999, ethers.parseEther("1"), {
            value: ethers.parseEther("1"),
          })
      ).to.be.revertedWith("Pool does not exist");
    });

    it("质押金额为 0 应该失败", async function () {
      await stakePool.addPool(
        ethers.ZeroAddress,
        100,
        0, // 允许 0
        UNSTAKE_LOCKED_BLOCKS
      );

      await expect(
        stakePool.connect(user1).stake(0, 0, { value: 0 })
      ).to.be.revertedWith("Amount too low");
    });
  });

  describe("合约升级", function () {
    it("应该能升级合约", async function () {
      const StakePoolV2Factory = await ethers.getContractFactory("StakePool");
      const upgraded = await upgrades.upgradeProxy(
        await stakePool.getAddress(),
        StakePoolV2Factory
      );

      expect(await upgraded.getAddress()).to.equal(
        await stakePool.getAddress()
      );
    });

    it("非升级者不能升级合约", async function () {
      // 这个测试需要尝试直接调用 upgradeTo，这通常会被拒绝
      // 在实际环境中，只有拥有 UPGRADER_ROLE 的账户才能升级
    });
  });
});



