import { ethers } from "hardhat";
import * as fs from "fs";

/**
 * 与已部署的合约交互的示例脚本
 * 使用前请先运行 deploy.ts 并确保 deployment-info.json 存在
 */
async function main() {
  // 读取部署信息
  if (!fs.existsSync("deployment-info.json")) {
    console.error("错误：找不到 deployment-info.json");
    console.error("请先运行部署脚本：npm run deploy:sepolia");
    process.exit(1);
  }

  const deployInfo = JSON.parse(fs.readFileSync("deployment-info.json", "utf-8"));
  const [user] = await ethers.getSigners();

  console.log("当前账户:", user.address);
  console.log("网络:", deployInfo.network);

  // 连接到合约
  const stakePool = await ethers.getContractAt(
    "StakePool",
    deployInfo.contracts.StakePool
  );
  const metaNodeToken = await ethers.getContractAt(
    "MetaNodeToken",
    deployInfo.contracts.MetaNodeToken
  );
  const mockToken = await ethers.getContractAt(
    "MockERC20",
    deployInfo.contracts.MockERC20
  );

  console.log("\n合约地址:");
  console.log("- StakePool:", await stakePool.getAddress());
  console.log("- MetaNodeToken:", await metaNodeToken.getAddress());
  console.log("- MockERC20:", await mockToken.getAddress());

  // 查询池信息
  console.log("\n=== 质押池信息 ===");
  const poolLength = await stakePool.poolLength();
  console.log("池数量:", poolLength.toString());

  for (let i = 0; i < Number(poolLength); i++) {
    const pool = await stakePool.getPoolInfo(i);
    console.log(`\nPool ${i}:`);
    console.log(
      "  质押代币:",
      pool.stTokenAddress === ethers.ZeroAddress
        ? "原生币 (ETH)"
        : pool.stTokenAddress
    );
    console.log("  权重:", pool.poolWeight.toString());
    console.log("  总质押量:", ethers.formatEther(pool.stTokenAmount));
    console.log("  最小质押:", ethers.formatEther(pool.minDepositAmount));
    console.log("  锁定区块:", pool.unstakeLockedBlocks.toString());
  }

  // 查询用户信息
  console.log("\n=== 用户信息 ===");
  for (let i = 0; i < Number(poolLength); i++) {
    const userInfo = await stakePool.getUserInfo(i, user.address);
    const pending = await stakePool.pendingReward(i, user.address);

    if (userInfo.stAmount > 0n || pending > 0n) {
      console.log(`\nPool ${i}:`);
      console.log("  质押量:", ethers.formatEther(userInfo.stAmount));
      console.log("  待领取奖励:", ethers.formatEther(pending), "MNT");
      console.log("  解质押请求数:", userInfo.requestCount.toString());

      if (userInfo.requestCount > 0n) {
        const requests = await stakePool.getUserRequests(i, user.address);
        console.log("  解质押请求:");
        for (let j = 0; j < requests.length; j++) {
          console.log(`    请求 ${j + 1}:`);
          console.log("      数量:", ethers.formatEther(requests[j].amount));
          console.log("      解锁区块:", requests[j].unlockBlock.toString());
        }
      }
    }
  }

  // 查询代币余额
  console.log("\n=== 代币余额 ===");
  const ethBalance = await ethers.provider.getBalance(user.address);
  const mntBalance = await metaNodeToken.balanceOf(user.address);
  const mockBalance = await mockToken.balanceOf(user.address);

  console.log("ETH 余额:", ethers.formatEther(ethBalance));
  console.log("MNT 余额:", ethers.formatEther(mntBalance));
  console.log("TST 余额:", ethers.formatEther(mockBalance));

  // 示例操作（注释掉，需要时取消注释）
  console.log("\n=== 示例操作 ===");
  console.log("要执行操作，请取消注释相应代码：");
  console.log("");

  // 1. 质押原生币到 Pool 0
  console.log("// 质押 0.1 ETH 到 Pool 0");
  console.log("// const tx1 = await stakePool.stake(0, ethers.parseEther('0.1'), {");
  console.log("//   value: ethers.parseEther('0.1')");
  console.log("// });");
  console.log("// await tx1.wait();");
  console.log("");

  // 2. 质押 ERC20 到 Pool 1
  console.log("// 质押 100 TST 到 Pool 1");
  console.log("// const approvalTx = await mockToken.approve(");
  console.log("//   await stakePool.getAddress(),");
  console.log("//   ethers.parseEther('100')");
  console.log("// );");
  console.log("// await approvalTx.wait();");
  console.log("// const tx2 = await stakePool.stake(1, ethers.parseEther('100'));");
  console.log("// await tx2.wait();");
  console.log("");

  // 3. 领取奖励
  console.log("// 领取 Pool 0 的奖励");
  console.log("// const tx3 = await stakePool.claimReward(0);");
  console.log("// await tx3.wait();");
  console.log("");

  // 4. 请求解质押
  console.log("// 请求解质押 Pool 0 中的 0.05 ETH");
  console.log("// const tx4 = await stakePool.requestUnstake(0, ethers.parseEther('0.05'));");
  console.log("// await tx4.wait();");
  console.log("");

  // 5. 提取解质押的代币
  console.log("// 提取已解锁的代币");
  console.log("// const tx5 = await stakePool.withdraw(0);");
  console.log("// await tx5.wait();");

  console.log("\n脚本执行完成！");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



