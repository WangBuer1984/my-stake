# 多池质押系统

> 基于区块链的多池质押系统，支持原生币和 ERC20 代币质押

## 功能特性

- ✅ 支持多个质押池
- ✅ 支持原生币（ETH/Sepolia ETH）质押
- ✅ 支持 ERC20 代币质押
- ✅ 基于权重的奖励分配机制
- ✅ 解质押锁定期保护
- ✅ 可升级合约架构（UUPS）
- ✅ 全局暂停功能
- ✅ 细粒度暂停控制（质押/解质押/提取/领奖独立控制）
- ✅ 时间窗口管理（设置开始/结束区块）
- ✅ 角色权限管理
- ✅ 防重入保护
- ✅ 完整的测试覆盖

## 合约架构

### StakePool.sol
主质押合约，实现了：
- 多池管理
- 质押/解质押功能
- 奖励计算和分配
- 细粒度暂停控制
- 时间窗口管理
- 管理员功能
- 可升级和暂停机制

### MetaNodeToken.sol
奖励代币合约（ERC20）：
- 标准 ERC20 实现
- 可铸造（仅限所有者）
- 可销毁

### MockERC20.sol
测试用 ERC20 代币合约

## 安装和配置

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```bash
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-API-KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
```

详细配置请参考：[SETUP.md](SETUP.md)

## 编译和测试

```bash
# 编译合约
npm run compile

# 运行测试
npm test

# 测试覆盖率
npm run test:coverage
```

## 部署指南

### 部署到 Sepolia 测试网

```bash
npm run deploy:sepolia
```

### 部署到本地测试网

```bash
# 终端 1: 启动本地节点
npx hardhat node

# 终端 2: 部署合约
npm run deploy:localhost
```

完整部署指南：[SETUP.md](SETUP.md)

## 使用指南

### 1. 查看合约状态

```javascript
// 获取池数量
const poolLength = await stakePool.poolLength();

// 获取池信息
const poolInfo = await stakePool.getPoolInfo(0);

// 获取用户信息
const userInfo = await stakePool.getUserInfo(0, userAddress);

// 查询待领取奖励
const pending = await stakePool.pendingReward(0, userAddress);
```

### 2. 质押原生币（ETH）

```javascript
// 质押 0.1 ETH 到 Pool 0
await stakePool.stake(
  0,  // poolId
  ethers.parseEther("0.1"),
  { value: ethers.parseEther("0.1") }
);
```

### 3. 质押 ERC20 代币

```javascript
// 先授权
await token.approve(stakePoolAddress, ethers.parseEther("100"));

// 质押 100 代币到 Pool 1
await stakePool.stake(1, ethers.parseEther("100"));
```

### 4. 领取奖励

```javascript
await stakePool.claimReward(0);
```

### 5. 解质押

```javascript
// 请求解质押 0.05 ETH
await stakePool.requestUnstake(0, ethers.parseEther("0.05"));

// 等待锁定期结束后提取
await stakePool.withdraw(0);
```

### 6. 管理员操作

#### 添加新池

```javascript
await stakePool.addPool(
  tokenAddress,    // 代币地址，address(0) 表示原生币
  100,             // 池权重
  ethers.parseEther("0.1"),  // 最小质押金额
  50               // 解质押锁定区块数
);
```

#### 更新池配置

```javascript
await stakePool.updatePool(
  poolId,
  150,             // 新权重
  ethers.parseEther("0.2"),  // 新最小质押金额
  100              // 新锁定区块数
);
```

#### 设置每区块奖励

```javascript
await stakePool.setMetaNodePerBlock(ethers.parseEther("20"));
```

#### 暂停控制

```javascript
// 全局暂停/恢复
await stakePool.pause();
await stakePool.unpause();

// 细粒度暂停控制
await stakePool.pauseStake();      // 只暂停质押
await stakePool.unpauseStake();    // 恢复质押
await stakePool.pauseClaim();      // 只暂停领奖
await stakePool.unpauseClaim();    // 恢复领奖
await stakePool.pauseWithdraw();   // 只暂停提取
await stakePool.unpauseWithdraw(); // 恢复提取
await stakePool.pauseUnstake();    // 只暂停解质押
await stakePool.unpauseUnstake();  // 恢复解质押
```

#### 时间窗口管理

```javascript
// 设置奖励开始和结束区块
await stakePool.setStartBlock(startBlock);
await stakePool.setEndBlock(endBlock);

// 查询时间窗口
const start = await stakePool.startBlock();
const end = await stakePool.endBlock();
```

## 数据结构

### Pool（质押池）

```solidity
struct Pool {
    address stTokenAddress;      // 质押代币地址，address(0) 表示原生币
    uint256 poolWeight;          // 池权重
    uint256 lastRewardBlock;     // 最后奖励区块
    uint256 accMetaNodePerST;    // 每个质押代币累积的 MetaNode 数量
    uint256 stTokenAmount;       // 池中总质押代币量
    uint256 minDepositAmount;    // 最小质押金额
    uint256 unstakeLockedBlocks; // 解质押锁定区块数
}
```

### User（用户信息）

```solidity
struct User {
    uint256 stAmount;            // 用户质押的代币数量
    uint256 finishedMetaNode;    // 已分配的 MetaNode 数量
    uint256 pendingMetaNode;     // 待领取的 MetaNode 数量
    UnstakeRequest[] requests;   // 解质押请求列表
}
```

### UnstakeRequest（解质押请求）

```solidity
struct UnstakeRequest {
    uint256 amount;              // 解质押数量
    uint256 unlockBlock;         // 解锁区块
}
```

## 奖励机制

### 奖励计算公式

每个用户的待领取奖励计算公式：

```
pending = user.stAmount * pool.accMetaNodePerST / 1e12 - user.finishedMetaNode + user.pendingMetaNode
```

其中 `accMetaNodePerST` 的更新公式：

```
pool.accMetaNodePerST += (blocks * metaNodePerBlock * pool.poolWeight / totalWeight * 1e12) / pool.stTokenAmount
```

### 时间窗口限制

奖励只在 `startBlock` 和 `endBlock` 之间发放：
- 在 `startBlock` 之前：不发放奖励
- 在 `startBlock` 和 `endBlock` 之间：正常发放
- 在 `endBlock` 之后：停止发放新奖励

详细解释请参考：[REWARD_EXPLAINED.md](REWARD_EXPLAINED.md)

## 安全特性

### 1. 防重入保护

所有涉及资金转移的函数都使用 `nonReentrant` 修饰符。

### 2. 权限控制

- `DEFAULT_ADMIN_ROLE`：默认管理员
- `ADMIN_ROLE`：管理员，可以添加/更新池、设置参数、暂停合约
- `UPGRADER_ROLE`：升级者，可以升级合约

### 3. 暂停机制

支持两级暂停：
- **全局暂停**：`pause()`/`unpause()` - 暂停所有用户操作
- **细粒度暂停**：独立控制每个功能的暂停状态

### 4. 安全转账

- 原生币使用 `call` 方法转账
- ERC20 使用 OpenZeppelin 的 `SafeERC20`

### 5. 输入验证

所有公开函数都进行参数验证。

## 升级合约

合约采用 UUPS 代理模式，支持升级：

```javascript
const StakePoolV2 = await ethers.getContractFactory("StakePoolV2");
const upgraded = await upgrades.upgradeProxy(proxyAddress, StakePoolV2);
```

## 功能详解

### 细粒度暂停控制

可以独立控制每个功能的暂停状态，而不影响其他功能：

**使用场景：**
- 发现领奖功能有问题 → 只暂停领奖，其他功能正常
- 需要维护提取功能 → 只暂停提取
- 暂时限制新质押 → 只暂停质押

**优势：**
- 精确控制风险
- 减少对用户影响
- 灵活的维护策略

### 时间窗口管理

支持设置奖励发放的时间范围：

**应用场景：**
- 限时质押活动（如：30 天限时高奖励）
- 延迟启动（如：1 周后开始发奖）
- 季节性计划（如：Q1/Q2/Q3 不同奖励）
- 自动停止（到期自动结束）

**示例：**
```javascript
// 限时 30 天活动
const blocksPerDay = 7200;
const endBlock = currentBlock + (30 * blocksPerDay);
await stakePool.setEndBlock(endBlock);
```

## 注意事项

1. **锁定期**：解质押后需要等待锁定期结束才能提取代币
2. **最小质押金额**：每个池都有最小质押金额要求
3. **Gas 费用**：在 Sepolia 测试网上需要测试 ETH
4. **奖励代币**：确保 StakePool 合约有足够的 MetaNodeToken
5. **时间窗口**：在 startBlock 和 endBlock 之外不会发放新奖励
6. **暂停优先级**：全局暂停 > 细粒度暂停

## 测试网水龙头

- Sepolia ETH: https://sepoliafaucet.com/
- Sepolia ETH (Alchemy): https://www.alchemy.com/faucets/ethereum-sepolia

## 相关文档

- [TUTORIAL.md](TUTORIAL.md) - 详细教学指南
- [QUICKSTART.md](QUICKSTART.md) - 快速开始
- [REWARD_EXPLAINED.md](REWARD_EXPLAINED.md) - 奖励计算详解
- [CODE_ANALYSIS.md](CODE_ANALYSIS.md) - 代码分析
- [SETUP.md](SETUP.md) - 配置与部署
- [REFERENCE.md](REFERENCE.md) - 开发参考

## 许可证

MIT

---

*最后更新：2025年10月*
