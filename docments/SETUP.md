# 配置与部署指南

> 完整的环境配置和部署流程

## 📋 目录

1. [环境配置](#环境配置)
2. [部署前检查](#部署前检查)
3. [部署步骤](#部署步骤)
4. [部署后验证](#部署后验证)

---

## ⚙️ 环境配置

### 1. 创建 .env 文件

在项目根目录创建 `.env` 文件：

```bash
touch .env
```

### 2. 配置内容

编辑 `.env` 文件，添加以下配置：

```bash
# Sepolia 测试网 RPC URL
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-API-KEY

# 部署账户私钥
PRIVATE_KEY=0x_your_private_key_here

# Etherscan API Key (用于验证合约)
ETHERSCAN_API_KEY=your_etherscan_api_key
```

### 3. 获取配置值

#### 📡 获取 RPC URL

**方法 1：Alchemy（推荐）**

1. 访问 [Alchemy](https://www.alchemy.com/)
2. 注册/登录
3. 创建 App：
   - Name: `My Stake App`
   - Chain: `Ethereum`
   - Network: `Sepolia`
4. 复制 HTTPS URL

**方法 2：Infura**

1. 访问 [Infura](https://infura.io/)
2. 创建项目
3. 选择 Sepolia
4. 复制 Project ID
5. URL: `https://sepolia.infura.io/v3/YOUR-PROJECT-ID`

**方法 3：公共 RPC（不推荐生产）**
```
https://rpc.sepolia.org
```

#### 🔑 获取私钥

**从 MetaMask 导出：**

1. 打开 MetaMask
2. 点击三个点 (⋮) → "账户详情"
3. 点击 "导出私钥"
4. 输入密码
5. 复制私钥

**⚠️ 安全警告：**
- 只使用测试账户
- 不要使用有真实资产的账户
- 不要分享私钥
- 不要提交到 Git

#### 📜 获取 Etherscan API Key

1. 访问 [Etherscan](https://etherscan.io/)
2. 注册/登录
3. 进入 [API Keys](https://etherscan.io/myapikey)
4. 创建新 API Key
5. 复制 Key

### 4. 获取测试 ETH

**推荐水龙头：**

1. **Alchemy Faucet**
   - https://www.alchemy.com/faucets/ethereum-sepolia
   - 每天 0.5 ETH

2. **Sepolia Faucet**
   - https://sepoliafaucet.com/
   - 需要 Alchemy 账户

3. **POW Faucet（无需注册）**
   - https://sepolia-faucet.pk910.de/
   - 通过挖矿获取

### 5. 验证配置

```bash
# 检查账户余额
npm run check:balance

# 应该显示你的地址和余额
```

---

## ✅ 部署前检查清单

### 环境配置
- [ ] `.env` 文件已创建
- [ ] `SEPOLIA_RPC_URL` 已配置
- [ ] `PRIVATE_KEY` 已填写（测试账户）
- [ ] `ETHERSCAN_API_KEY` 已填写
- [ ] `.env` 在 `.gitignore` 中

### 账户准备
- [ ] 账户有足够 Sepolia ETH（≥ 0.5 ETH）
- [ ] 运行 `npm run check:balance` 验证

### 代码检查
- [ ] 运行 `npm install` 安装依赖
- [ ] 运行 `npm run compile` 编译成功
- [ ] 运行 `npm test` 测试通过

---

## 🚀 部署步骤

### 1. 部署合约

```bash
npm run deploy:sepolia
```

**部署内容：**
- MetaNodeToken（奖励代币）
- MockERC20（测试质押代币）
- StakePool（主合约 + 代理）
- 两个质押池（ETH 和 ERC20）

**预计时间：** 2-5 分钟

### 2. 查看部署信息

部署完成后会生成 `deployment-info.json`：

```json
{
  "network": "sepolia",
  "metaNodeToken": "0x...",
  "mockERC20": "0x...",
  "stakePoolProxy": "0x...",
  "stakePoolImplementation": "0x...",
  "deployer": "0x...",
  "timestamp": "...",
  "pools": [
    {
      "id": 0,
      "stToken": "ETH",
      "weight": 100,
      "minDeposit": "0.01",
      "lockBlocks": 50
    },
    {
      "id": 1,
      "stToken": "0x...",
      "weight": 200,
      "minDeposit": "100",
      "lockBlocks": 100
    }
  ]
}
```

### 3. 备份部署信息

```bash
# 复制部署信息
cp deployment-info.json deployment-info.backup.json

# 记录重要地址
echo "StakePool: $(cat deployment-info.json | jq -r .stakePoolProxy)"
```

---

## 🔍 部署后验证

### 1. 验证合约地址

```bash
# 在 Sepolia Etherscan 查看
https://sepolia.etherscan.io/address/<合约地址>
```

检查：
- [ ] MetaNodeToken 已部署
- [ ] MockERC20 已部署
- [ ] StakePool 已部署
- [ ] 合约经过验证（如果配置了 ETHERSCAN_API_KEY）

### 2. 验证合约状态

```bash
npm run interact:sepolia
```

检查：
- [ ] 池数量正确（2个）
- [ ] MetaNodeToken 余额正确
- [ ] 每区块奖励正确

### 3. 功能测试

**质押测试：**
```bash
# 质押 0.01 ETH 到 Pool 0
# 在 interact.ts 中执行
```

**领奖测试：**
```bash
# 等待几个区块
# 查看待领取奖励
# 执行领奖
```

**解质押测试：**
```bash
# 请求解质押
# 等待锁定期
# 提取代币
```

### 4. 在 MetaMask 添加代币

**添加 MetaNodeToken：**
- 代币合约地址：从 `deployment-info.json` 获取
- 代币符号：MNT
- 小数位数：18

**添加 MockERC20：**
- 代币合约地址：从 `deployment-info.json` 获取
- 代币符号：TST
- 小数位数：18

---

## 📊 部署参数说明

### 默认配置

#### MetaNodeToken
- **名称**：MetaNode Token
- **符号**：MNT
- **初始供应量**：10,000,000 MNT
- **转移到 StakePool**：5,000,000 MNT

#### StakePool
- **每区块奖励**：10 MNT
- **可升级**：是（UUPS 模式）

#### Pool 0（原生币）
- **质押代币**：ETH
- **权重**：100
- **最小质押**：0.01 ETH
- **解质押锁定**：50 区块（约 10 分钟）

#### Pool 1（ERC20）
- **质押代币**：MockERC20 (TST)
- **权重**：200
- **最小质押**：100 TST
- **解质押锁定**：100 区块（约 20 分钟）

### 自定义参数

编辑 `scripts/deploy.ts`：

```typescript
// 修改初始供应量
const initialSupply = ethers.parseEther("10000000");

// 修改每区块奖励
const metaNodePerBlock = ethers.parseEther("10");

// 修改池配置
await stakePool.addPool(
  ethers.ZeroAddress,           // ETH
  100,                           // 权重
  ethers.parseEther("0.01"),    // 最小质押
  50                             // 锁定区块
);
```

---

## 💰 Gas 消耗估算

| 操作 | 预估 Gas | ETH (20 gwei) |
|------|---------|---------------|
| 部署 MetaNodeToken | 1,000,000 | ~0.02 ETH |
| 部署 MockERC20 | 800,000 | ~0.016 ETH |
| 部署 StakePool | 3,000,000 | ~0.06 ETH |
| 添加池 | 100,000 | ~0.002 ETH |
| **总计** | **~5,000,000** | **~0.1 ETH** |

**用户操作 Gas：**
| 操作 | Gas |
|------|-----|
| 质押 | ~150,000 |
| 解质押 | ~100,000 |
| 提取 | ~70,000 |
| 领奖 | ~80,000 |

---

## ⚠️ 重要提醒

### 1. 私钥安全
```bash
# 确保 .env 在 .gitignore 中
echo ".env" >> .gitignore
git add .gitignore
git commit -m "Add .env to gitignore"
```

- ❌ 不要提交 `.env` 到 Git
- ❌ 不要分享私钥
- ✅ 使用测试账户
- ✅ 定期轮换 API Keys

### 2. Gas 费用
- 部署需要约 0.1-0.3 ETH
- 避开 Gas 高峰时段
- 可以调整 Gas Price

### 3. 测试充分
- 本地测试优先
- 小额测试功能
- 验证奖励计算

### 4. 合约升级
- 保存 UPGRADER_ROLE 私钥
- 升级前充分测试
- 了解 UUPS 升级原理

---

## 🔒 安全最佳实践

### .gitignore 配置

```bash
# 环境变量
.env
*.env
.env.local
.env.production

# 部署信息（可选）
deployment-info.json
deployment-info.backup.json
```

### 环境变量（生产）

```bash
# CI/CD 中使用环境变量
export SEPOLIA_RPC_URL="https://..."
export PRIVATE_KEY="0x..."
export ETHERSCAN_API_KEY="..."
```

### 硬件钱包（主网）

对于主网部署，使用硬件钱包：
- Ledger
- Trezor

---

## 🆘 常见错误

### 错误 1：找不到 .env
```
Error: Cannot find module '.env'
```
**解决**：确保 `.env` 在项目根目录

### 错误 2：RPC URL 无效
```
Error: invalid RPC URL
```
**解决**：检查 URL 格式

### 错误 3：私钥无效
```
Error: invalid private key
```
**解决**：
- 确保 64 个十六进制字符
- 可带或不带 `0x` 前缀

### 错误 4：余额不足
```
Error: insufficient funds
```
**解决**：从水龙头获取测试 ETH

### 错误 5：Gas 估算失败
```
Error: gas estimation failed
```
**解决**：
- 检查参数是否正确
- 确保账户有足够 ETH
- 检查合约逻辑

---

## ✨ 部署完成后

### 1. 通知团队
- 分享 `deployment-info.json`
- 提供 Etherscan 链接

### 2. 文档更新
- 更新合约地址
- 更新 API 文档

### 3. 监控
- 定期检查合约状态
- 监控奖励代币余额
- 关注用户反馈

### 4. 下一步
- 开发前端界面
- 添加更多质押池
- 优化用户体验

---

## 🔗 有用的链接

- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [Sepolia 水龙头](https://sepoliafaucet.com/)
- [Alchemy](https://www.alchemy.com/)
- [Infura](https://infura.io/)
- [Hardhat 文档](https://hardhat.org/)

---

**部署愉快！** 🚀

*最后更新：2025年10月*

