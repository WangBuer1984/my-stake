import { ethers } from "hardhat";
import * as fs from "fs";

async function main() {
  const deployInfo = JSON.parse(fs.readFileSync("deployment-info.json", "utf-8"));
  const [user] = await ethers.getSigners();

  // 连接合约
  const stakePool = await ethers.getContractAt("StakePool", deployInfo.contracts.StakePool);
  const metaNode = await ethers.getContractAt("MetaNodeToken", deployInfo.contracts.MetaNodeToken);
  
  console.log("=== 快速功能测试 ===\n");
  console.log("测试账户:", user.address);
  console.log("网络:", deployInfo.network, "\n");

  // 测试 1: 质押 ETH
  console.log("📝 测试 1: 质押 0.01 ETH 到 Pool 0");
  const stakeTx = await stakePool.stake(0, ethers.parseEther("0.01"), {
    value: ethers.parseEther("0.01")
  });
  await stakeTx.wait();
  console.log("✅ 质押成功！");
  console.log("   交易哈希:", stakeTx.hash);
  console.log("   Etherscan:", `https://sepolia.etherscan.io/tx/${stakeTx.hash}\n`);

  // 查看质押信息
  const userInfo = await stakePool.getUserInfo(0, user.address);
  console.log("📊 质押信息:");
  console.log("   质押量:", ethers.formatEther(userInfo.stAmount), "ETH");
  console.log("   待领取奖励:", ethers.formatEther(userInfo.pendingMetaNode), "MNT\n");

  // 等待几个区块
  console.log("⏳ 等待 5 个区块...");
  const startBlock = await ethers.provider.getBlockNumber();
  
  // 等待新区块
  for (let i = 0; i < 5; i++) {
    await new Promise(resolve => setTimeout(resolve, 15000)); // 等待 15 秒
    const currentBlock = await ethers.provider.getBlockNumber();
    console.log(`   区块 ${currentBlock} (${i + 1}/5)`);
  }
  console.log();

  // 查看奖励
  const pending = await stakePool.pendingReward(0, user.address);
  console.log("💰 待领取奖励:", ethers.formatEther(pending), "MNT");
  
  if (pending > 0n) {
    console.log("\n📝 测试 2: 领取奖励");
    const balanceBefore = await metaNode.balanceOf(user.address);
    
    const claimTx = await stakePool.claimReward(0);
    await claimTx.wait();
    console.log("✅ 领取成功！");
    console.log("   交易哈希:", claimTx.hash);
    
    const balanceAfter = await metaNode.balanceOf(user.address);
    const claimed = balanceAfter - balanceBefore;
    console.log("   领取数量:", ethers.formatEther(claimed), "MNT");
  }

  console.log("\n=== 测试完成 ===");
  console.log("\n📋 更多测试请查看: TEST_GUIDE.md");
  console.log("🔍 查看合约: https://sepolia.etherscan.io/address/" + deployInfo.contracts.StakePool);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

