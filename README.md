# 多池质押系统 (Multi-Pool Staking System)

> 🎓 **教学项目**：基于区块链的多池质押系统，支持原生币和 ERC20 代币质押

## 📚 文档导航

**📂 所有详细文档在 [`docments`](./docments/) 文件夹！（10个精简文档，7150+行内容）**

### 🚀 快速开始

1. **[docments/INDEX.md](./docments/INDEX.md)** - 📍 **从这里开始** - 完整文档导航
2. **[docments/QUICKSTART.md](./docments/QUICKSTART.md)** - ⚡ 5分钟快速部署
3. **[docments/TUTORIAL.md](./docments/TUTORIAL.md)** - 🎓 深度教学指南（1600+ 行）

### 📖 核心文档（10个）

| 文档 | 说明 | 推荐度 |
|------|------|--------|
| [INDEX.md](./docments/INDEX.md) | 📍 文档导航 | ⭐⭐⭐⭐⭐ |
| [README.md](./docments/README.md) | 📖 完整项目文档 | ⭐⭐⭐⭐ |
| [TUTORIAL.md](./docments/TUTORIAL.md) | 🎓 详细教学（1600+行） | ⭐⭐⭐⭐⭐ |
| [QUICKSTART.md](./docments/QUICKSTART.md) | ⚡ 快速开始 | ⭐⭐⭐⭐ |
| [WHY_AND_HOW.md](./docments/WHY_AND_HOW.md) | 🎓 核心概念解答 | ⭐⭐⭐⭐⭐ |
| [BEGINNER_GUIDE.md](./docments/BEGINNER_GUIDE.md) | 🎓 初学者完全指南 | ⭐⭐⭐⭐⭐ |
| [WORKFLOW_VISUAL.md](./docments/WORKFLOW_VISUAL.md) | 🔄 可视化工作流程 | ⭐⭐⭐⭐⭐ |
| [REWARD_EXPLAINED.md](./docments/REWARD_EXPLAINED.md) | 🔥 奖励计算详解（780+行） | ⭐⭐⭐⭐⭐ |
| [CODE_ANALYSIS.md](./docments/CODE_ANALYSIS.md) | 🔍 代码分析（1000+行） | ⭐⭐⭐ |
| [SETUP.md](./docments/SETUP.md) | ⚙️ 配置与部署 | ⭐⭐⭐⭐ |
| [REFERENCE.md](./docments/REFERENCE.md) | 📋 开发参考 | ⭐⭐⭐ |

---

## ✨ 功能特性

- ✅ 支持多个质押池
- ✅ 支持原生币（ETH/Sepolia ETH）质押
- ✅ 支持 ERC20 代币质押
- ✅ 基于权重的奖励分配机制
- ✅ 解质押锁定期保护
- ✅ 可升级合约架构（UUPS）
- ✅ 全局暂停功能
- ✅ 细粒度暂停控制（质押/解质押/提取/领奖 独立控制）
- ✅ 时间窗口管理（设置开始/结束区块）
- ✅ 角色权限管理
- ✅ 防重入保护
- ✅ 完整的测试覆盖（50+ 测试用例）

---

## 🚀 快速命令

```bash
# 安装依赖
npm install

# 编译合约
npm run compile

# 运行测试
npm test

# 部署到 Sepolia
npm run deploy:sepolia

# 与合约交互
npm run interact:sepolia
```

详细命令请查看：[docments/REFERENCE.md](./docments/REFERENCE.md)

---

## 📁 项目结构

```
my-stake/
├── docments/              # 📚 所有文档（7个，4700+行）
│   ├── INDEX.md          # 文档导航入口
│   ├── TUTORIAL.md       # 详细教学指南
│   ├── README.md         # 完整项目文档
│   ├── QUICKSTART.md     # 快速开始
│   ├── REWARD_EXPLAINED.md # 奖励计算详解
│   ├── CODE_ANALYSIS.md  # 代码对比分析
│   ├── SETUP.md          # 配置与部署
│   └── REFERENCE.md      # 开发参考
├── contracts/            # 💎 智能合约
│   ├── StakePool.sol     # 主质押合约（655行）
│   ├── MetaNodeToken.sol # 奖励代币
│   └── MockERC20.sol     # 测试代币
├── scripts/              # 🔨 部署和交互脚本
├── test/                 # 🧪 测试文件
├── hardhat.config.ts     # ⚙️ Hardhat 配置
└── package.json          # 📦 项目配置
```

---

## 📊 项目统计

### 合约
- ✅ 3 个智能合约
- ✅ 基于 OpenZeppelin v5.0
- ✅ Solidity 0.8.20
- ✅ UUPS 可升级架构

### 测试
- ✅ 12 个测试套件
- ✅ 50+ 个测试用例
- ✅ 完整功能覆盖

### 文档
- ✅ **7 个精简文档**
- ✅ 超过 **4700 行**中文说明
- ✅ 详细代码示例和解析
- ✅ 数学推导和原理讲解
- ✅ 完整功能文档

---

## 🎓 学习路径

### 📚 教学路径（最推荐）

1. 📖 [docments/TUTORIAL.md](./docments/TUTORIAL.md) - 深入学习原理 ⭐
2. 🔥 [docments/REWARD_EXPLAINED.md](./docments/REWARD_EXPLAINED.md) - 理解奖励计算
3. ⚡ [docments/QUICKSTART.md](./docments/QUICKSTART.md) - 动手实践

### ⚡ 快速上手路径

1. 📍 [docments/INDEX.md](./docments/INDEX.md) - 了解文档结构
2. ⚡ [docments/QUICKSTART.md](./docments/QUICKSTART.md) - 快速开始
3. ⚙️ [docments/SETUP.md](./docments/SETUP.md) - 配置部署

### 🔍 深度研究路径

1. 🎓 [docments/TUTORIAL.md](./docments/TUTORIAL.md) - 理论学习
2. 🔍 [docments/CODE_ANALYSIS.md](./docments/CODE_ANALYSIS.md) - 代码分析
3. 💻 [contracts/StakePool.sol](./contracts/StakePool.sol) - 阅读源码

---

## 🔥 核心功能

### 细粒度暂停控制

可以独立控制每个功能的暂停状态：

```javascript
await stakePool.pauseClaim();      // 只暂停领奖
await stakePool.pauseWithdraw();   // 只暂停提取
// 其他功能继续正常运行
```

**优势：**
- 精确控制风险
- 减少对用户影响
- 灵活的维护策略

### 时间窗口管理

支持设置奖励发放的时间范围：

```javascript
// 设置 30 天限时活动
const endBlock = currentBlock + (30 * 7200);
await stakePool.setEndBlock(endBlock);
```

**应用场景：**
- 限时质押活动
- 延迟启动
- 季节性计划
- 自动停止

---

## 🔗 相关链接

- [Hardhat 文档](https://hardhat.org/docs)
- [OpenZeppelin 文档](https://docs.openzeppelin.com/)
- [Sepolia 浏览器](https://sepolia.etherscan.io/)
- [Sepolia 水龙头](https://sepoliafaucet.com/)

---

## 📞 获取帮助

1. **查看文档**：[docments/INDEX.md](./docments/INDEX.md)
2. **常见问题**：[docments/QUICKSTART.md#常见问题](./docments/QUICKSTART.md)
3. **命令参考**：[docments/REFERENCE.md](./docments/REFERENCE.md)
4. **学习教程**：[docments/TUTORIAL.md](./docments/TUTORIAL.md)

---

## 🎉 开始你的旅程

**立即查看 [`docments/INDEX.md`](./docments/INDEX.md) 开始学习！** 📚

**推荐阅读顺序：**
1. INDEX.md - 了解文档结构
2. TUTORIAL.md - 深入学习原理 ⭐
3. REWARD_EXPLAINED.md - 理解奖励计算 🔥
4. QUICKSTART.md - 动手实践
5. SETUP.md - 配置部署

---

*项目：多池质押系统*  
*文档数量：7个精简文档*  
*总内容量：4700+行*  
*最后更新：2025年10月*
