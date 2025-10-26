# 功能测试指南

> 完整的合约功能测试命令和步骤

## 📋 部署信息

```
网络: Sepolia
StakePool: 0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4
MetaNodeToken: 0x8f39dB026eEC7734F6E9BF2614bd0feA20f715bd
MockERC20: 0xf2191A4eB33DB43A9eA1D4f42316134bCa64E7F7
```

---

## 🚀 快速测试命令

### 1. 查看合约状态

```bash
npm run interact:sepolia
```

这个命令会显示：
- ✅ 所有池的信息（权重、总质押量、锁定期等）
- ✅ 你的质押信息
- ✅ 待领取的奖励
- ✅ 解质押请求
- ✅ 代币余额

---

## 📝 详细测试步骤

### 测试 1：质押原生币（ETH）

**命令：**
```bash
npx hardhat console --network sepolia
```

**在控制台中执行：**
```javascript
// 1. 连接合约
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");

// 2. 质押 0.01 ETH 到 Pool 0
const tx1 = await stakePool.stake(0, ethers.parseEther("0.01"), {
  value: ethers.parseEther("0.01")
});
await tx1.wait();
console.log("✅ 质押成功！交易哈希:", tx1.hash);

// 3. 查看质押信息
const userInfo = await stakePool.getUserInfo(0, (await ethers.getSigners())[0].address);
console.log("质押量:", ethers.formatEther(userInfo.stAmount), "ETH");
```

**在 Etherscan 查看：**
```
https://sepolia.etherscan.io/tx/[交易哈希]
```

---

### 测试 2：质押 ERC20 代币

**在 Hardhat 控制台中：**
```javascript
// 1. 连接合约
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");
const mockToken = await ethers.getContractAt("MockERC20", "0xf2191A4eB33DB43A9eA1D4f42316134bCa64E7F7");

// 2. 先铸造一些测试代币
const mintTx = await mockToken.mint((await ethers.getSigners())[0].address, ethers.parseEther("1000"));
await mintTx.wait();
console.log("✅ 铸造了 1000 TST");

// 3. 授权
const approveTx = await mockToken.approve(await stakePool.getAddress(), ethers.parseEther("100"));
await approveTx.wait();
console.log("✅ 授权成功");

// 4. 质押 100 TST 到 Pool 1
const stakeTx = await stakePool.stake(1, ethers.parseEther("100"));
await stakeTx.wait();
console.log("✅ 质押成功！");

// 5. 查看质押信息
const userInfo = await stakePool.getUserInfo(1, (await ethers.getSigners())[0].address);
console.log("质押量:", ethers.formatEther(userInfo.stAmount), "TST");
```

---

### 测试 3：等待区块并查看奖励

**方法 1：在测试网等待**
```bash
# 等待几分钟（Sepolia 约 12 秒一个区块）
# 然后查看待领取奖励
npm run interact:sepolia
```

**方法 2：在本地网络快速测试**
```bash
# 终端 1：启动本地网络
npx hardhat node

# 终端 2：部署到本地
npm run deploy:localhost

# 终端 3：进入控制台
npx hardhat console --network localhost
```

**在本地控制台中：**
```javascript
const stakePool = await ethers.getContractAt("StakePool", "部署地址");
const [user] = await ethers.getSigners();

// 质押
await stakePool.stake(0, ethers.parseEther("1"), {value: ethers.parseEther("1")});

// 挖 100 个区块
for(let i = 0; i < 100; i++) {
  await ethers.provider.send("evm_mine", []);
}

// 查看奖励
const pending = await stakePool.pendingReward(0, user.address);
console.log("待领取奖励:", ethers.formatEther(pending), "MNT");
```

---

### 测试 4：领取奖励

**在控制台中：**
```javascript
// 1. 查看当前奖励
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");
const metaNode = await ethers.getContractAt("MetaNodeToken", "0x8f39dB026eEC7734F6E9BF2614bd0feA20f715bd");
const [user] = await ethers.getSigners();

const pendingBefore = await stakePool.pendingReward(0, user.address);
console.log("领取前奖励:", ethers.formatEther(pendingBefore), "MNT");

// 2. 领取奖励
const claimTx = await stakePool.claimReward(0);
await claimTx.wait();
console.log("✅ 领取成功！");

// 3. 查看余额变化
const balance = await metaNode.balanceOf(user.address);
console.log("MNT 余额:", ethers.formatEther(balance));
```

---

### 测试 5：请求解质押

**在控制台中：**
```javascript
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");

// 1. 查看当前质押量
const userInfo = await stakePool.getUserInfo(0, (await ethers.getSigners())[0].address);
console.log("当前质押量:", ethers.formatEther(userInfo.stAmount), "ETH");

// 2. 请求解质押一半
const unstakeTx = await stakePool.requestUnstake(0, ethers.parseEther("0.005"));
await unstakeTx.wait();
console.log("✅ 解质押请求已提交");

// 3. 查看解质押请求
const requests = await stakePool.getUserRequests(0, (await ethers.getSigners())[0].address);
console.log("解质押请求数:", requests.length);
console.log("解锁区块:", requests[0].unlockBlock.toString());
console.log("当前区块:", (await ethers.provider.getBlockNumber()).toString());
```

---

### 测试 6：提取解质押的代币

**等待锁定期后（50个区块，约10分钟）：**
```javascript
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");
const [user] = await ethers.getSigners();

// 1. 检查是否可以提取
const requests = await stakePool.getUserRequests(0, user.address);
const currentBlock = await ethers.provider.getBlockNumber();
console.log("当前区块:", currentBlock);
console.log("解锁区块:", requests[0].unlockBlock.toString());

if (currentBlock >= requests[0].unlockBlock) {
  // 2. 查看余额变化前
  const balanceBefore = await ethers.provider.getBalance(user.address);
  
  // 3. 提取
  const withdrawTx = await stakePool.withdraw(0);
  await withdrawTx.wait();
  console.log("✅ 提取成功！");
  
  // 4. 查看余额变化后
  const balanceAfter = await ethers.provider.getBalance(user.address);
  console.log("余额增加:", ethers.formatEther(balanceAfter - balanceBefore), "ETH");
} else {
  console.log("⏳ 还需等待", (requests[0].unlockBlock - currentBlock).toString(), "个区块");
}
```

---

### 测试 7：暂停功能（管理员）

**测试全局暂停：**
```javascript
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");

// 1. 暂停合约
const pauseTx = await stakePool.pause();
await pauseTx.wait();
console.log("✅ 合约已暂停");

// 2. 尝试质押（应该失败）
try {
  await stakePool.stake(0, ethers.parseEther("0.01"), {value: ethers.parseEther("0.01")});
} catch (error) {
  console.log("❌ 质押失败（预期）:", error.message);
}

// 3. 恢复合约
const unpauseTx = await stakePool.unpause();
await unpauseTx.wait();
console.log("✅ 合约已恢复");
```

**测试细粒度暂停：**
```javascript
// 1. 只暂停领奖
const pauseClaimTx = await stakePool.pauseClaim();
await pauseClaimTx.wait();
console.log("✅ 领奖已暂停");

// 2. 质押仍然可以
await stakePool.stake(0, ethers.parseEther("0.01"), {value: ethers.parseEther("0.01")});
console.log("✅ 质押成功（其他功能正常）");

// 3. 领奖会失败
try {
  await stakePool.claimReward(0);
} catch (error) {
  console.log("❌ 领奖失败（预期）");
}

// 4. 恢复领奖
await stakePool.unpauseClaim();
console.log("✅ 领奖已恢复");
```

---

### 测试 8：时间窗口管理

```javascript
const stakePool = await ethers.getContractAt("StakePool", "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4");

// 1. 查看当前时间窗口
const startBlock = await stakePool.startBlock();
const endBlock = await stakePool.endBlock();
const currentBlock = await ethers.provider.getBlockNumber();

console.log("开始区块:", startBlock.toString());
console.log("结束区块:", endBlock.toString());
console.log("当前区块:", currentBlock);

// 2. 设置结束区块（100 个区块后）
const newEndBlock = currentBlock + 100;
const setEndTx = await stakePool.setEndBlock(newEndBlock);
await setEndTx.wait();
console.log("✅ 结束区块已设置为:", newEndBlock);

// 3. 等待超过结束区块后，奖励应该停止累积
```

---

## 🔍 在 Etherscan 上查看

### 查看合约
```
StakePool: https://sepolia.etherscan.io/address/0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4
MetaNodeToken: https://sepolia.etherscan.io/address/0x8f39dB026eEC7734F6E9BF2614bd0feA20f715bd
MockERC20: https://sepolia.etherscan.io/address/0xf2191A4eB33DB43A9eA1D4f42316134bCa64E7F7
```

### 在 MetaMask 添加代币

**添加 MetaNodeToken (MNT):**
- 代币合约地址: `0x8f39dB026eEC7734F6E9BF2614bd0feA20f715bd`
- 代币符号: MNT
- 小数位数: 18

**添加 MockERC20 (TST):**
- 代币合约地址: `0xf2191A4eB33DB43A9eA1D4f42316134bCa64E7F7`
- 代币符号: TST
- 小数位数: 18

---

## 📊 完整测试流程

### 测试脚本（推荐）

创建 `scripts/test-functions.ts`:

```typescript
import { ethers } from "hardhat";

async function main() {
  const stakePool = await ethers.getContractAt(
    "StakePool", 
    "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4"
  );
  const mockToken = await ethers.getContractAt(
    "MockERC20", 
    "0xf2191A4eB33DB43A9eA1D4f42316134bCa64E7F7"
  );
  const [user] = await ethers.getSigners();

  console.log("=== 测试开始 ===\n");

  // 测试 1: 质押 ETH
  console.log("1. 质押 0.01 ETH...");
  const tx1 = await stakePool.stake(0, ethers.parseEther("0.01"), {
    value: ethers.parseEther("0.01")
  });
  await tx1.wait();
  console.log("✅ 质押成功\n");

  // 测试 2: 查看信息
  console.log("2. 查看质押信息...");
  const userInfo = await stakePool.getUserInfo(0, user.address);
  console.log("质押量:", ethers.formatEther(userInfo.stAmount), "ETH\n");

  // 测试 3: 等待并查看奖励
  console.log("3. 等待 10 个区块...");
  for (let i = 0; i < 10; i++) {
    await ethers.provider.send("evm_mine", []);
  }
  const pending = await stakePool.pendingReward(0, user.address);
  console.log("待领取奖励:", ethers.formatEther(pending), "MNT\n");

  // 测试 4: 领取奖励
  console.log("4. 领取奖励...");
  const tx2 = await stakePool.claimReward(0);
  await tx2.wait();
  console.log("✅ 领取成功\n");

  console.log("=== 测试完成 ===");
}

main().catch(console.error);
```

**运行测试脚本：**
```bash
npx hardhat run scripts/test-functions.ts --network sepolia
```

---

## ⚡ 快捷命令总结

```bash
# 查看状态
npm run interact:sepolia

# 进入控制台（交互式测试）
npx hardhat console --network sepolia

# 查看交易
# https://sepolia.etherscan.io/tx/[交易哈希]

# 查看合约
# https://sepolia.etherscan.io/address/[合约地址]

# 检查余额
npm run check:balance
```

---

## 🆘 故障排除

### 问题 1: "Insufficient balance"
```bash
# 获取更多测试 ETH
# https://sepoliafaucet.com/
```

### 问题 2: "Transaction reverted"
```bash
# 查看详细错误
npx hardhat console --network sepolia
# 然后执行失败的交易查看详细信息
```

### 问题 3: "Nonce too high"
```bash
# 在 MetaMask 中重置账户
# Settings -> Advanced -> Reset Account
```

---

**祝测试顺利！** 🚀

