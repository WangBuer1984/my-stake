# 创建 .env 文件指南

## 快速创建

### 方法 1：复制模板（推荐）

```bash
# 在项目根目录执行
cp env.template .env
```

然后编辑 `.env` 文件，填入你的真实配置。

### 方法 2：手动创建

```bash
# 在项目根目录执行
cat > .env << 'EOF'
# Sepolia 测试网配置
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-API-KEY
PRIVATE_KEY=0x0000000000000000000000000000000000000000000000000000000000000000
ETHERSCAN_API_KEY=YOUR_ETHERSCAN_API_KEY
EOF
```

---

## 📝 配置说明

### 1. SEPOLIA_RPC_URL

**获取步骤：**

1. 访问 [Alchemy](https://www.alchemy.com/)
2. 注册/登录账户
3. 点击 "Create App"
4. 配置：
   - Name: `My Stake App`
   - Chain: `Ethereum`
   - Network: `Sepolia`
5. 创建后，点击 "View Key"
6. 复制 "HTTPS" URL

**示例：**
```bash
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/abcdef1234567890
```

### 2. PRIVATE_KEY

**从 MetaMask 导出：**

1. 打开 MetaMask 扩展
2. 确保在正确的账户上
3. 点击三个点 (⋮) → "账户详情"
4. 点击 "导出私钥"
5. 输入密码确认
6. 复制私钥

**⚠️ 安全警告：**
- ❌ 不要使用有真实资产的账户
- ❌ 不要分享私钥
- ❌ 不要将 .env 提交到 Git
- ✅ 使用专门的测试账户

**示例：**
```bash
PRIVATE_KEY=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
```

### 3. ETHERSCAN_API_KEY

**获取步骤：**

1. 访问 [Etherscan](https://etherscan.io/)
2. 注册/登录账户
3. 进入 [API Keys](https://etherscan.io/myapikey) 页面
4. 点击 "Add" 创建新的 API Key
5. 输入 App Name: `My Stake`
6. 复制生成的 API Key

**示例：**
```bash
ETHERSCAN_API_KEY=ABC123DEF456GHI789
```

---

## ✅ 验证配置

创建 `.env` 文件后，运行以下命令验证：

```bash
# 检查账户余额
npm run check:balance
```

应该显示你的账户地址和余额。

---

## 🔒 安全检查

### 确保 .env 被 Git 忽略

```bash
# 检查 .gitignore
cat .gitignore | grep .env
```

应该看到：
```
.env
*.env
.env.local
.env.production
```

### 验证 .env 未被追踪

```bash
# 检查 Git 状态
git status
```

如果看到 `.env` 文件，立即执行：

```bash
echo ".env" >> .gitignore
git add .gitignore
git commit -m "Add .env to gitignore"
```

---

## 📋 完整示例

创建后，你的 `.env` 文件应该类似：

```bash
# Sepolia 测试网配置
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/abcd1234efgh5678ijkl
PRIVATE_KEY=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
ETHERSCAN_API_KEY=ABCDEFGH123456789IJKLMNOP

# 可选配置
# REPORT_GAS=true
```

---

## 🆘 常见问题

### Q: 找不到 .env 文件？
A: .env 文件可能被隐藏，使用 `ls -a` 查看所有文件。

### Q: RPC URL 无效？
A: 确保复制完整的 URL，包括 API Key。

### Q: 私钥格式错误？
A: 私钥应该是 64 个十六进制字符，可以带或不带 `0x` 前缀。

### Q: 账户余额不足？
A: 访问 [Sepolia 水龙头](https://sepoliafaucet.com/) 获取测试 ETH。

---

## 📚 相关文档

- [SETUP.md](docments/SETUP.md) - 完整配置指南
- [QUICKSTART.md](docments/QUICKSTART.md) - 快速开始

---

**配置完成后，运行 `npm test` 确保一切正常！** 🚀

