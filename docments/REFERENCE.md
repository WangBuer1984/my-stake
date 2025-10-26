# 开发参考手册

> 项目结构说明 + 常用命令速查

## 📋 目录

1. [项目结构](#项目结构)
2. [常用命令](#常用命令)
3. [合约说明](#合约说明)
4. [开发技巧](#开发技巧)

---

## 📁 项目结构

```
my-stake/
├── contracts/                  # 智能合约
│   ├── StakePool.sol          # 主质押合约
│   ├── MetaNodeToken.sol      # 奖励代币
│   └── MockERC20.sol          # 测试代币
│
├── scripts/                    # 部署脚本
│   ├── deploy.ts              # 完整部署
│   ├── deploy-token.ts        # 部署 ERC20
│   ├── interact.ts            # 合约交互
│   └── check-balance.ts       # 检查余额
│
├── test/                       # 测试文件
│   └── StakePool.test.ts      # 测试套件
│
├── docments/                   # 📚 文档
│   ├── INDEX.md               # 导航入口
│   ├── TUTORIAL.md            # 教学指南
│   ├── README.md              # 完整文档
│   ├── QUICKSTART.md          # 快速开始
│   ├── V2_GUIDE.md            # v2.0 指南
│   ├── REWARD_EXPLAINED.md    # 奖励计算
│   ├── CODE_ANALYSIS.md       # 代码分析
│   ├── SETUP.md               # 配置部署
│   └── REFERENCE.md           # 本文件
│
├── hardhat.config.ts          # Hardhat 配置
├── package.json               # 项目配置
├── tsconfig.json              # TypeScript 配置
├── .gitignore                 # Git 忽略
├── .env                       # 环境变量
└── README.md                  # 项目入口
```

---

## 💻 常用命令

### 基础命令

```bash
# 安装依赖
npm install

# 编译合约
npm run compile

# 运行测试
npm test

# 测试覆盖率
npm run test:coverage

# 清理缓存
npx hardhat clean
```

### 部署命令

```bash
# 部署到 Sepolia
npm run deploy:sepolia

# 部署到本地网络
npm run deploy:localhost

# 单独部署测试代币
npm run deploy:token
```

### 交互命令

```bash
# 与 Sepolia 合约交互
npm run interact:sepolia

# 与本地合约交互
npm run interact:localhost

# 检查账户余额
npm run check:balance
```

### Hardhat 命令

```bash
# 启动本地节点
npx hardhat node

# 运行特定测试
npx hardhat test test/StakePool.test.ts

# 匹配测试用例
npx hardhat test --grep "应该能质押"

# Gas 报告
REPORT_GAS=true npx hardhat test

# 控制台
npx hardhat console --network sepolia
```

### 合约验证

```bash
# 验证合约（自动）
npm run deploy:sepolia
# 脚本会自动验证

# 手动验证
npx hardhat verify --network sepolia <地址> <参数>

# 示例
npx hardhat verify --network sepolia \
  0x1234... \
  "0xToken地址" \
  "1000000000000000000"
```

---

## 📜 合约说明

### StakePool.sol

**主质押合约**

**核心功能：**
- `stake(pid, amount)` - 质押代币
- `requestUnstake(pid, amount)` - 请求解质押
- `withdraw(pid)` - 提取已解锁代币
- `claimReward(pid)` - 领取奖励

**管理功能：**
- `addPool()` - 添加质押池
- `updatePool()` - 更新池配置
- `setMetaNodePerBlock()` - 设置每区块奖励
- `pause()/unpause()` - 全局暂停
- `pauseStake()/unpauseStake()` - 细粒度暂停

**查询功能：**
- `pendingReward(pid, user)` - 查询待领取奖励
- `getUserInfo(pid, user)` - 查询用户信息
- `getPoolInfo(pid)` - 查询池信息
- `getUserRequests(pid, user)` - 查询解质押请求

**数据结构：**
```solidity
struct Pool {
    address stTokenAddress;      // 质押代币地址
    uint256 poolWeight;          // 池权重
    uint256 lastRewardBlock;     // 最后奖励区块
    uint256 accMetaNodePerST;    // 累积奖励
    uint256 stTokenAmount;       // 总质押量
    uint256 minDepositAmount;    // 最小质押
    uint256 unstakeLockedBlocks; // 锁定区块数
}

struct User {
    uint256 stAmount;            // 质押量
    uint256 finishedMetaNode;    // 已分配奖励
    uint256 pendingMetaNode;     // 待领取奖励
    UnstakeRequest[] requests;   // 解质押请求
}

struct UnstakeRequest {
    uint256 amount;              // 金额
    uint256 unlockBlock;         // 解锁区块
}
```

### MetaNodeToken.sol

**奖励代币合约**

```solidity
// 标准 ERC20 功能
function transfer(to, amount)
function approve(spender, amount)
function transferFrom(from, to, amount)

// 管理功能（仅所有者）
function mint(to, amount)
function burn(amount)
```

### MockERC20.sol

**测试代币合约**

```solidity
// 任何人都可以铸造（仅用于测试）
function mint(to, amount)
```

---

## 🔧 开发技巧

### 本地开发

```bash
# 终端 1：启动本地节点
npx hardhat node

# 终端 2：部署合约
npm run deploy:localhost

# 终端 3：交互测试
npm run interact:localhost
```

### 调试技巧

```bash
# 详细测试输出
npx hardhat test --verbose

# 单个测试
npx hardhat test --grep "特定测试名"

# Gas 报告
REPORT_GAS=true npm test

# 堆栈跟踪
npx hardhat test --trace
```

### 常见问题

**1. 编译错误**
```bash
# 清理缓存
npx hardhat clean

# 重新编译
npm run compile
```

**2. 测试失败**
```bash
# 查看详细错误
npx hardhat test --verbose

# 单独运行失败的测试
npx hardhat test --grep "失败的测试"
```

**3. 部署失败**
```bash
# 检查余额
npm run check:balance

# 检查 .env 配置
cat .env

# 查看详细错误
npm run deploy:sepolia -- --verbose
```

**4. Gas 估算失败**
```bash
# 在本地网络测试
npm run deploy:localhost

# 检查参数是否正确
# 确保账户有足够余额
```

### 测试技巧

```typescript
// 时间旅行（跳过区块）
await mine(100); // 挖 100 个区块

// 获取事件
const tx = await contract.function();
const receipt = await tx.wait();
const events = receipt.logs;

// 预期错误
await expect(
  contract.function()
).to.be.revertedWith("错误信息");

// 检查余额变化
await expect(() =>
  contract.function()
).to.changeEtherBalance(user, amount);
```

### 升级合约

```typescript
// 部署新版本
const V2 = await ethers.getContractFactory("StakePoolV2");

// 升级代理
const upgraded = await upgrades.upgradeProxy(
  proxyAddress,
  V2
);

// 验证升级
console.log("升级成功:", upgraded.address);
```

---

## 📊 性能优化

### Gas 优化技巧

**1. 批量操作**
```solidity
// ❌ 避免多次调用
for (uint i = 0; i < n; i++) {
    updatePool(i);
}

// ✅ 使用批量函数
massUpdatePools();
```

**2. 状态变量优化**
```solidity
// ✅ 使用局部变量
uint256 temp = stateVar;
// ... 使用 temp 进行计算
stateVar = temp;
```

**3. 短路逻辑**
```solidity
// ✅ 便宜的检查放前面
require(amount > 0 && balance >= amount);
```

### 安全最佳实践

**1. 重入保护**
```solidity
// ✅ 使用 nonReentrant
function withdraw() external nonReentrant {
    // ...
}
```

**2. 检查-效果-交互**
```solidity
// ✅ 先更新状态，再转账
balance[msg.sender] = 0;
payable(msg.sender).transfer(amount);
```

**3. 使用 SafeERC20**
```solidity
// ✅ 安全转账
token.safeTransfer(to, amount);
```

---

## 🔗 有用的资源

### 官方文档
- [Hardhat](https://hardhat.org/docs)
- [OpenZeppelin](https://docs.openzeppelin.com/)
- [Ethers.js](https://docs.ethers.org/)
- [Solidity](https://docs.soliditylang.org/)

### 测试网资源
- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [Sepolia 水龙头](https://sepoliafaucet.com/)
- [Alchemy](https://www.alchemy.com/)

### 开发工具
- [Remix IDE](https://remix.ethereum.org/)
- [Tenderly](https://tenderly.co/)
- [Etherscan](https://etherscan.io/)

---

## 🎯 快速参考

### 环境变量
```bash
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/xxx
PRIVATE_KEY=0xxxx
ETHERSCAN_API_KEY=xxx
```

### 重要地址（Sepolia）
```bash
# 在 deployment-info.json 中查看
cat deployment-info.json | jq .stakePoolProxy
```

### Gas Price（Sepolia）
```bash
# 通常 1-20 gwei
# 查看当前 gas price
cast gas-price --rpc-url $SEPOLIA_RPC_URL
```

### 区块时间
- Sepolia: ~12 秒/区块
- 1 小时 ≈ 300 区块
- 1 天 ≈ 7200 区块

---

**祝开发愉快！** 🚀

*最后更新：2025年10月*

