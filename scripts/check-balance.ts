import { ethers } from "hardhat";

/**
 * 检查部署账户的余额
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  const network = await ethers.provider.getNetwork();

  console.log("==========================================");
  console.log("账户余额检查");
  console.log("==========================================");
  console.log("网络:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("账户地址:", deployer.address);
  console.log("余额:", ethers.formatEther(balance), "ETH");
  console.log("==========================================");

  // 检查余额是否足够
  const minBalance = ethers.parseEther("0.1");
  const recommendedBalance = ethers.parseEther("0.5");

  if (balance < minBalance) {
    console.log("⚠️  警告：余额不足！");
    console.log("最小需要:", ethers.formatEther(minBalance), "ETH");
    console.log("建议余额:", ethers.formatEther(recommendedBalance), "ETH");
    console.log("\n请从水龙头获取测试 ETH:");
    console.log("Sepolia 水龙头: https://sepoliafaucet.com/");
    process.exit(1);
  } else if (balance < recommendedBalance) {
    console.log("⚠️  提示：建议有更多余额以确保部署顺利");
    console.log("建议余额:", ethers.formatEther(recommendedBalance), "ETH");
  } else {
    console.log("✅ 余额充足，可以开始部署！");
  }

  console.log("==========================================");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



