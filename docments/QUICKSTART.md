# 快速开始指南

## 📋 前置要求

- Node.js >= 16.x
- npm 或 yarn
- MetaMask 钱包
- Sepolia 测试网 ETH（从[水龙头](https://sepoliafaucet.com/)获取）

## 🚀 5分钟快速部署

### 1️⃣ 克隆并安装

```bash
cd my-stake
npm install
```

### 2️⃣ 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-API-KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
```

**获取 RPC URL：**
1. 访问 [Alchemy](https://www.alchemy.com/)
2. 注册并创建一个 Sepolia 应用
3. 复制 API URL

**获取私钥：**
1. 打开 MetaMask
2. 点击账户详情 → 导出私钥
3. ⚠️ **注意：不要泄露私钥！**

### 3️⃣ 编译合约

```bash
npm run compile
```

### 4️⃣ 运行测试

```bash
npm test
```

你应该看到所有测试都通过 ✅

### 5️⃣ 部署到 Sepolia

```bash
npm run deploy:sepolia
```

部署完成后，你会看到：
```
=================================================================
部署完成！
=================================================================

合约地址:
- MetaNodeToken: 0x...
- MockERC20 (测试代币): 0x...
- StakePool (代理): 0x...

配置信息:
- 每区块奖励: 10.0 MNT
- 奖励代币总量: 5000000.0 MNT
- Pool 0: 原生币, 权重 100, 最小质押 0.01 ETH
- Pool 1: ERC20, 权重 200, 最小质押 100 TST

=================================================================
```

**合约地址已保存到 `deployment-info.json`**

## 🎮 开始使用

### 查看合约信息

```bash
npm run interact:sepolia
```

这会显示：
- 所有池的信息
- 你的质押情况
- 你的代币余额

### 在 MetaMask 中添加代币

1. 打开 MetaMask
2. 切换到 Sepolia 测试网
3. 点击"导入代币"
4. 粘贴 MetaNodeToken 地址（从 deployment-info.json）
5. 代币符号：MNT

### 使用 Etherscan 查看合约

访问：`https://sepolia.etherscan.io/address/[你的StakePool地址]`

## 💡 常见操作

### 质押原生币（ETH）

编辑 `scripts/interact.ts`，取消注释：

```typescript
const tx1 = await stakePool.stake(0, ethers.parseEther('0.1'), {
  value: ethers.parseEther('0.1')
});
await tx1.wait();
console.log("质押成功！");
```

然后运行：
```bash
npm run interact:sepolia
```

### 质押 ERC20 代币

编辑 `scripts/interact.ts`，取消注释：

```typescript
// 先授权
const approvalTx = await mockToken.approve(
  await stakePool.getAddress(),
  ethers.parseEther('100')
);
await approvalTx.wait();

// 质押
const tx2 = await stakePool.stake(1, ethers.parseEther('100'));
await tx2.wait();
console.log("质押成功！");
```

### 领取奖励

```typescript
const tx3 = await stakePool.claimReward(0); // Pool 0
await tx3.wait();
console.log("奖励已领取！");
```

### 解质押

```typescript
// 1. 请求解质押
const tx4 = await stakePool.requestUnstake(0, ethers.parseEther('0.05'));
await tx4.wait();
console.log("解质押请求已创建！");

// 2. 等待锁定期（约10分钟）

// 3. 提取代币
const tx5 = await stakePool.withdraw(0);
await tx5.wait();
console.log("代币已提取！");
```

## 🔧 本地开发

### 启动本地节点

终端 1：
```bash
npx hardhat node
```

这会启动一个本地区块链并提供 20 个测试账户。

### 部署到本地

终端 2：
```bash
npm run deploy:localhost
```

### 与本地合约交互

```bash
npm run interact:localhost
```

## 📊 测试覆盖率

```bash
npm run test:coverage
```

## 🎯 下一步

1. **添加新的质押池**
   - 部署新的 ERC20 代币：`npm run deploy:token`
   - 调用 `stakePool.addPool(...)` 添加池

2. **自定义配置**
   - 修改每区块奖励：`stakePool.setMetaNodePerBlock(...)`
   - 更新池权重：`stakePool.updatePool(...)`

3. **在前端使用**
   - 使用 ethers.js 连接到合约
   - 参考 `scripts/interact.ts` 中的代码

## ❓ 常见问题

### Q: 交易失败：insufficient funds
A: 确保你的账户有足够的 Sepolia ETH。从[水龙头](https://sepoliafaucet.com/)获取。

### Q: 无法领取奖励
A: 确保：
1. 你已经质押了代币
2. 已经过了几个区块（有待领取的奖励）
3. StakePool 合约有足够的 MetaNodeToken

### Q: 解质押后无法提取
A: 检查锁定期是否已经结束。在 Sepolia 上，50 个区块约需要 10 分钟。

### Q: 合约升级如何操作？
A: 
```typescript
const StakePoolV2 = await ethers.getContractFactory("StakePool");
const upgraded = await upgrades.upgradeProxy(stakePoolAddress, StakePoolV2);
```

## 🔗 有用的链接

- [Sepolia 水龙头](https://sepoliafaucet.com/)
- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [Alchemy Dashboard](https://dashboard.alchemy.com/)
- [Hardhat 文档](https://hardhat.org/docs)
- [OpenZeppelin 文档](https://docs.openzeppelin.com/)

## 🆘 需要帮助？

如果遇到问题：
1. 检查 `.env` 配置是否正确
2. 确保有足够的测试 ETH
3. 查看 `deployment-info.json` 中的合约地址
4. 检查 Etherscan 上的交易状态

## 🎉 完成！

现在你已经成功部署并运行了一个功能完整的质押系统！

尝试添加新功能：
- 添加更多质押池
- 调整奖励参数
- 开发前端界面
- 集成到你的 DApp 中

祝你好运！🚀



