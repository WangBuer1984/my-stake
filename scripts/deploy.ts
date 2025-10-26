import { ethers, upgrades } from "hardhat";

async function main() {
  console.log("开始部署合约...");

  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log(
    "账户余额:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "ETH"
  );

  // 1. 部署 MetaNodeToken
  console.log("\n1. 部署 MetaNodeToken...");
  const MetaNodeTokenFactory = await ethers.getContractFactory("MetaNodeToken");
  const initialSupply = ethers.parseEther("10000000"); // 1000万代币
  const metaNodeToken = await MetaNodeTokenFactory.deploy(
    "MetaNode Token",
    "MNT",
    initialSupply
  );
  await metaNodeToken.waitForDeployment();
  const metaNodeTokenAddress = await metaNodeToken.getAddress();
  console.log("MetaNodeToken 部署地址:", metaNodeTokenAddress);

  // 2. 部署 MockERC20（用于测试）
  console.log("\n2. 部署 MockERC20 (测试用质押代币)...");
  const MockERC20Factory = await ethers.getContractFactory("MockERC20");
  const mockToken = await MockERC20Factory.deploy(
    "Test Stake Token",
    "TST",
    ethers.parseEther("1000000")
  );
  await mockToken.waitForDeployment();
  const mockTokenAddress = await mockToken.getAddress();
  console.log("MockERC20 部署地址:", mockTokenAddress);

  // 3. 部署 StakePool（可升级代理）
  console.log("\n3. 部署 StakePool (可升级合约)...");
  const metaNodePerBlock = ethers.parseEther("10"); // 每个区块 10 个 MetaNode
  const StakePoolFactory = await ethers.getContractFactory("StakePool");
  const stakePool = await upgrades.deployProxy(
    StakePoolFactory,
    [metaNodeTokenAddress, metaNodePerBlock],
    {
      initializer: "initialize",
      kind: "uups",
    }
  );
  await stakePool.waitForDeployment();
  const stakePoolAddress = await stakePool.getAddress();
  console.log("StakePool 代理地址:", stakePoolAddress);

  // 4. 转移 MetaNodeToken 到 StakePool 用于奖励
  console.log("\n4. 转移 MetaNodeToken 到 StakePool...");
  const rewardAmount = ethers.parseEther("5000000"); // 500万代币用于奖励
  await metaNodeToken.transfer(stakePoolAddress, rewardAmount);
  console.log("已转移", ethers.formatEther(rewardAmount), "MNT 到 StakePool");

  // 5. 添加质押池
  console.log("\n5. 添加质押池...");

  // Pool 0: 原生币池 (ETH/Sepolia ETH)
  const tx1 = await stakePool.addPool(
    ethers.ZeroAddress, // 原生币
    100, // 权重
    ethers.parseEther("0.01"), // 最小质押 0.01 ETH
    50 // 解质押锁定 50 个区块（约 10 分钟）
  );
  await tx1.wait();
  console.log("Pool 0 (原生币池) 已添加");

  // Pool 1: ERC20 代币池
  const tx2 = await stakePool.addPool(
    mockTokenAddress, // MockERC20
    200, // 权重（是原生币池的 2 倍）
    ethers.parseEther("100"), // 最小质押 100 TST
    100 // 解质押锁定 100 个区块（约 20 分钟）
  );
  await tx2.wait();
  console.log("Pool 1 (ERC20 代币池) 已添加");

  // 打印部署摘要
  console.log("\n" + "=".repeat(60));
  console.log("部署完成！");
  console.log("=".repeat(60));
  console.log("\n合约地址:");
  console.log("- MetaNodeToken:", metaNodeTokenAddress);
  console.log("- MockERC20 (测试代币):", mockTokenAddress);
  console.log("- StakePool (代理):", stakePoolAddress);

  console.log("\n配置信息:");
  console.log("- 每区块奖励:", ethers.formatEther(metaNodePerBlock), "MNT");
  console.log("- 奖励代币总量:", ethers.formatEther(rewardAmount), "MNT");
  console.log("- Pool 0: 原生币, 权重 100, 最小质押 0.01 ETH");
  console.log("- Pool 1: ERC20, 权重 200, 最小质押 100 TST");

  console.log("\n" + "=".repeat(60));
  console.log("请保存这些地址！");
  console.log("=".repeat(60));

  // 保存部署信息到文件
  const fs = require("fs");
  const deployInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      MetaNodeToken: metaNodeTokenAddress,
      MockERC20: mockTokenAddress,
      StakePool: stakePoolAddress,
    },
    config: {
      metaNodePerBlock: metaNodePerBlock.toString(),
      rewardAmount: rewardAmount.toString(),
    },
  };

  fs.writeFileSync(
    "deployment-info.json",
    JSON.stringify(deployInfo, null, 2)
  );
  console.log("\n部署信息已保存到 deployment-info.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



