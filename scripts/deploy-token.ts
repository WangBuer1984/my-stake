import { ethers } from "hardhat";

/**
 * 单独部署测试用 ERC20 代币
 * 用于在已有 StakePool 的情况下添加新的质押代币
 */
async function main() {
  console.log("开始部署测试用 ERC20 代币...");

  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log(
    "账户余额:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "ETH"
  );

  // 部署 MockERC20
  console.log("\n部署 MockERC20...");
  const MockERC20Factory = await ethers.getContractFactory("MockERC20");
  
  // 你可以修改这些参数
  const tokenName = "Test Stake Token";
  const tokenSymbol = "TST";
  const initialSupply = ethers.parseEther("1000000"); // 100万代币

  const mockToken = await MockERC20Factory.deploy(
    tokenName,
    tokenSymbol,
    initialSupply
  );
  await mockToken.waitForDeployment();
  
  const tokenAddress = await mockToken.getAddress();
  console.log("MockERC20 部署成功！");
  console.log("代币地址:", tokenAddress);
  console.log("代币名称:", tokenName);
  console.log("代币符号:", tokenSymbol);
  console.log("初始供应量:", ethers.formatEther(initialSupply));

  console.log("\n你可以使用这个地址在 StakePool 中添加新的质押池：");
  console.log(`await stakePool.addPool("${tokenAddress}", poolWeight, minDeposit, lockBlocks);`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



