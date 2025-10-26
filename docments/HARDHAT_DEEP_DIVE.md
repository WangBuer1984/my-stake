# Hardhat 深度解析

> 详细解释 Hardhat 如何与 TypeScript 脚本交互

## 🎯 核心问题

**Hardhat 是如何与 scripts 下的 TypeScript 脚本交互的？**

## 📋 目录

1. [Hardhat 运行时环境（HRE）](#hardhat-运行时环境hre)
2. [脚本执行流程](#脚本执行流程)
3. [TypeScript 到 JavaScript 的转换](#typescript-到-javascript-的转换)
4. [ethers 对象的注入](#ethers-对象的注入)
5. [网络连接机制](#网络连接机制)
6. [实际示例分析](#实际示例分析)

---

## 🔧 Hardhat 运行时环境（HRE）

### 什么是 HRE？

**HRE = Hardhat Runtime Environment（Hardhat 运行时环境）**

```typescript
// 这是 Hardhat 在背后创建的一个全局对象
interface HardhatRuntimeEnvironment {
  config: HardhatConfig;        // 配置信息
  ethers: EthersPlugin;          // ethers.js 库
  network: Network;              // 当前网络
  artifacts: Artifacts;          // 编译产物
  tasks: TasksMap;               // 任务列表
  // ... 更多属性
}
```

### HRE 是如何工作的？

```
当你运行：
npx hardhat run scripts/deploy.ts --network sepolia

Hardhat 做了什么：

1️⃣ 读取配置
   └─ 读取 hardhat.config.ts
   └─ 解析网络配置
   └─ 加载插件

2️⃣ 创建 HRE 对象
   └─ 包含所有 Hardhat 功能
   └─ 注入 ethers 等插件
   └─ 设置网络连接

3️⃣ 运行脚本
   └─ 使用 ts-node 执行 TypeScript
   └─ 将 HRE 注入到脚本中
   └─ 脚本可以访问 ethers、network 等
```

---

## 🔄 脚本执行流程

### 完整流程图

```
命令行输入
    ↓
npx hardhat run scripts/deploy.ts --network sepolia
    ↓
┌─────────────────────────────────────────┐
│ 第 1 步：Hardhat 初始化                │
├─────────────────────────────────────────┤
│ - 查找 hardhat.config.ts               │
│ - 解析配置文件                          │
│ - 加载所有插件                          │
│ - 验证配置有效性                        │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 2 步：创建运行时环境                │
├─────────────────────────────────────────┤
│ const hre = {                           │
│   config: parsedConfig,                 │
│   ethers: ethersPlugin,                 │
│   network: {                            │
│     name: "sepolia",                    │
│     config: sepoliaConfig               │
│   },                                    │
│   artifacts: artifactsManager           │
│ };                                      │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 3 步：设置网络连接                  │
├─────────────────────────────────────────┤
│ - 读取 SEPOLIA_RPC_URL                  │
│ - 读取 PRIVATE_KEY                      │
│ - 创建 Provider 连接到 Sepolia         │
│ - 创建 Signer（账户）                   │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 4 步：TypeScript 编译                │
├─────────────────────────────────────────┤
│ - 使用 ts-node 实时编译                │
│ - deploy.ts → deploy.js (内存中)       │
│ - 检查类型错误                          │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 5 步：注入全局对象                  │
├─────────────────────────────────────────┤
│ global.hre = hre;                       │
│ global.ethers = hre.ethers;             │
│ global.network = hre.network;           │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 6 步：执行脚本                      │
├─────────────────────────────────────────┤
│ - 运行 deploy.js                        │
│ - 脚本可以直接使用 ethers               │
│ - 脚本可以访问 network 等               │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ 第 7 步：脚本执行内容                  │
├─────────────────────────────────────────┤
│ - 编译合约（如果需要）                  │
│ - 部署合约                              │
│ - 与合约交互                            │
│ - 输出结果                              │
└─────────────────────────────────────────┘
    ↓
退出
```

---

## 📝 TypeScript 到 JavaScript 的转换

### Hardhat 如何处理 TypeScript？

**1. ts-node 实时编译**

```typescript
// scripts/deploy.ts (你写的代码)
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("部署地址:", deployer.address);
}

main().catch(console.error);
```

**Hardhat 在背后做了什么：**

```javascript
// 第 1 步：ts-node 读取 TypeScript
const tsCode = fs.readFileSync("scripts/deploy.ts", "utf-8");

// 第 2 步：TypeScript 编译器处理
const jsCode = ts.transpile(tsCode, tsconfig);

// 第 3 步：处理 import 语句
// import { ethers } from "hardhat"
// 变成：
// const { ethers } = require("hardhat")
// 或者直接使用全局的 ethers

// 第 4 步：执行 JavaScript
eval(jsCode); // 实际上更复杂，但原理类似
```

### 为什么可以直接 import { ethers } from "hardhat"？

**答案：Hardhat 插件系统**

```typescript
// hardhat.config.ts
import "@nomicfoundation/hardhat-toolbox";

// 这一行做了什么：
// 1. 加载 hardhat-ethers 插件
// 2. 插件将 ethers 注入到 HRE
// 3. "hardhat" 模块导出 HRE 的内容
```

**详细过程：**

```typescript
// 当你写：
import { ethers } from "hardhat";

// 实际上发生了：

// 1. Node.js 加载 "hardhat" 模块
const hardhat = require("hardhat");

// 2. Hardhat 返回 HRE 对象
module.exports = hre;

// 3. 你得到的 ethers 就是 hre.ethers
const { ethers } = hre;

// 4. ethers 已经配置好网络连接
ethers.provider // → 连接到 Sepolia
ethers.getSigners() // → 使用你的私钥
```

---

## 💉 ethers 对象的注入

### ethers 对象是如何创建的？

**完整流程：**

```typescript
// 第 1 步：hardhat-ethers 插件初始化
// 在 @nomicfoundation/hardhat-toolbox 中

import { extendEnvironment } from "hardhat/config";
import { ethers as ethersLib } from "ethers";

extendEnvironment((hre) => {
  // 读取网络配置
  const networkConfig = hre.config.networks[hre.network.name];
  
  // 创建 Provider
  const provider = new ethersLib.JsonRpcProvider(
    networkConfig.url // "https://eth-sepolia.g.alchemy.com/v2/..."
  );
  
  // 创建 Wallets（Signers）
  const wallets = networkConfig.accounts.map(privateKey => 
    new ethersLib.Wallet(privateKey, provider)
  );
  
  // 创建 ethers 对象
  hre.ethers = {
    provider,
    getSigners: async () => wallets,
    getContractFactory: async (name) => {
      const artifact = await hre.artifacts.readArtifact(name);
      return new ethersLib.ContractFactory(
        artifact.abi,
        artifact.bytecode,
        wallets[0] // 默认使用第一个账户
      );
    },
    getContractAt: async (name, address) => {
      const artifact = await hre.artifacts.readArtifact(name);
      return new ethersLib.Contract(
        address,
        artifact.abi,
        wallets[0]
      );
    },
    // ... 更多方法
  };
});
```

### 详细示例分析

**你的脚本：**

```typescript
// scripts/deploy.ts
import { ethers } from "hardhat";

async function main() {
  // 1. getSigners
  const [deployer] = await ethers.getSigners();
  
  // 2. getContractFactory
  const StakePool = await ethers.getContractFactory("StakePool");
  
  // 3. deploy
  const stakePool = await StakePool.deploy();
  
  // 4. getAddress
  const address = await stakePool.getAddress();
  
  console.log("合约地址:", address);
}
```

**背后发生了什么：**

```typescript
// 1. getSigners 调用
async function getSigners() {
  // 从 hardhat.config.ts 读取
  const accounts = [process.env.PRIVATE_KEY];
  
  // 创建钱包
  const wallet = new ethers.Wallet(
    accounts[0],
    provider // 已经连接到 Sepolia
  );
  
  return [wallet];
}

// deployer 现在是一个连接到 Sepolia 的钱包
// deployer.address = "0x9f9ba..."
// deployer.provider = JsonRpcProvider("https://eth-sepolia...")

// 2. getContractFactory 调用
async function getContractFactory(name: "StakePool") {
  // 读取编译产物
  const artifact = await artifacts.readArtifact("StakePool");
  // artifact = {
  //   abi: [...],
  //   bytecode: "0x608060...",
  //   contractName: "StakePool"
  // }
  
  // 创建 ContractFactory
  return new ethers.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    deployer // 使用部署者钱包
  );
}

// 3. deploy 调用
async function deploy() {
  // 创建部署交易
  const deployTx = {
    data: bytecode, // 合约字节码
    from: deployer.address,
    // ... gas 等参数
  };
  
  // 签名并发送
  const tx = await deployer.sendTransaction(deployTx);
  
  // 等待确认
  const receipt = await tx.wait();
  
  // 获取合约地址
  const contractAddress = receipt.contractAddress;
  
  // 创建合约实例
  return new ethers.Contract(
    contractAddress,
    abi,
    deployer
  );
}

// 4. getAddress 调用
async function getAddress() {
  // 返回合约地址
  return this.address; // 或 this.target（ethers v6）
}
```

---

## 🌐 网络连接机制

### 网络是如何选择的？

**命令行参数：**
```bash
npx hardhat run scripts/deploy.ts --network sepolia
                                            ↑
                                        指定网络
```

**Hardhat 处理流程：**

```typescript
// 1. 解析命令行参数
const args = parseArguments(process.argv);
// args = {
//   task: "run",
//   script: "scripts/deploy.ts",
//   network: "sepolia"
// }

// 2. 读取网络配置
const config = require("./hardhat.config.ts");
const networkConfig = config.networks[args.network];
// networkConfig = {
//   url: "https://eth-sepolia.g.alchemy.com/v2/...",
//   accounts: ["0x...私钥"]
// }

// 3. 创建 Provider
const provider = new JsonRpcProvider(networkConfig.url);

// 4. 测试连接
await provider.getNetwork();
// 返回: { name: "sepolia", chainId: 11155111 }

// 5. 创建 Signer
const signer = new Wallet(networkConfig.accounts[0], provider);

// 6. 现在所有交易都会发送到 Sepolia
```

### 不同网络的对比

```typescript
// 本地网络
npx hardhat run scripts/deploy.ts --network localhost
// → 连接到 http://127.0.0.1:8545
// → 使用本地节点的测试账户
// → 交易立即确认（毫秒级）

// Sepolia 测试网
npx hardhat run scripts/deploy.ts --network sepolia
// → 连接到 Alchemy RPC
// → 使用你的私钥
// → 交易需要等待（约 12 秒）

// 主网（如果配置了）
npx hardhat run scripts/deploy.ts --network mainnet
// → 连接到主网 RPC
// → 使用你的私钥
// → 花费真实 ETH
```

---

## 🔍 实际示例分析

### 示例 1：部署脚本

**你的代码：**
```typescript
// scripts/deploy.ts
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const StakePool = await ethers.getContractFactory("StakePool");
  const stakePool = await StakePool.deploy();
  await stakePool.waitForDeployment();
  
  console.log("合约地址:", await stakePool.getAddress());
}

main().catch(console.error);
```

**完整执行流程：**

```typescript
// ============= Hardhat 初始化阶段 =============

// 1. 读取配置
const config = loadConfig("hardhat.config.ts");

// 2. 创建 HRE
const hre = {
  config,
  ethers: null, // 等待插件注入
  network: { name: "sepolia" },
  artifacts: new Artifacts()
};

// 3. 加载插件
loadPlugin("@nomicfoundation/hardhat-toolbox");

// 4. hardhat-ethers 插件扩展 HRE
hre.ethers = {
  provider: new JsonRpcProvider(config.networks.sepolia.url),
  getSigners: async () => {
    const pk = process.env.PRIVATE_KEY;
    return [new Wallet(pk, hre.ethers.provider)];
  },
  getContractFactory: async (name) => {
    const artifact = await hre.artifacts.readArtifact(name);
    const signer = (await hre.ethers.getSigners())[0];
    return new ContractFactory(artifact.abi, artifact.bytecode, signer);
  }
};

// ============= 脚本执行阶段 =============

// 5. TypeScript 编译
const jsCode = compileTypeScript("scripts/deploy.ts");

// 6. 注入全局变量
global.ethers = hre.ethers;
global.hre = hre;

// 7. 执行脚本
async function main() {
  // 7.1 获取签名者
  const [deployer] = await ethers.getSigners();
  // 返回: Wallet {
  //   address: "0x9f9ba...",
  //   provider: JsonRpcProvider("https://eth-sepolia...")
  // }
  
  // 7.2 获取合约工厂
  const StakePool = await ethers.getContractFactory("StakePool");
  // 读取: artifacts/contracts/StakePool.sol/StakePool.json
  // 返回: ContractFactory {
  //   abi: [...],
  //   bytecode: "0x608060...",
  //   signer: deployer
  // }
  
  // 7.3 部署合约
  const stakePool = await StakePool.deploy();
  // 内部执行：
  // const tx = await deployer.sendTransaction({
  //   data: bytecode,
  //   from: deployer.address
  // });
  // const receipt = await tx.wait();
  // return new Contract(receipt.contractAddress, abi, deployer);
  
  // 7.4 等待部署完成
  await stakePool.waitForDeployment();
  // 等待交易确认（1 个区块）
  
  // 7.5 输出地址
  console.log("合约地址:", await stakePool.getAddress());
  // 输出: 0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4
}

main().catch(console.error);
```

### 示例 2：交互脚本

**你的代码：**
```typescript
// scripts/interact.ts
import { ethers } from "hardhat";

async function main() {
  const stakePool = await ethers.getContractAt(
    "StakePool",
    "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4"
  );
  
  const poolLength = await stakePool.poolLength();
  console.log("池数量:", poolLength);
}
```

**完整执行流程：**

```typescript
// 1. getContractAt 调用
async function getContractAt(name, address) {
  // 读取 ABI
  const artifact = await artifacts.readArtifact("StakePool");
  
  // 获取签名者
  const signer = (await ethers.getSigners())[0];
  
  // 创建合约实例
  const contract = new ethers.Contract(
    address,         // 合约地址
    artifact.abi,    // 合约 ABI
    signer          // 签名者（连接到 Sepolia）
  );
  
  return contract;
}

// 2. 现在可以调用合约方法
const poolLength = await stakePool.poolLength();

// 背后的 RPC 调用：
// POST https://eth-sepolia.g.alchemy.com/v2/YOUR-KEY
// {
//   "jsonrpc": "2.0",
//   "method": "eth_call",
//   "params": [{
//     "to": "0xfc4ef57FF46eD91aA6597F2b2Ce81099d9B4aff4",
//     "data": "0x081e3eda" // poolLength() 的函数选择器
//   }, "latest"],
//   "id": 1
// }

// 返回：
// {
//   "jsonrpc": "2.0",
//   "result": "0x0000000000000000000000000000000000000000000000000000000000000002",
//   "id": 1
// }

// ethers.js 解码：
// 0x02 → BigInt(2)
```

---

## 🔧 配置文件的作用

### hardhat.config.ts 如何被使用？

```typescript
// hardhat.config.ts
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "dotenv/config";

const config: HardhatUserConfig = {
  solidity: "0.8.22",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL,
      accounts: [process.env.PRIVATE_KEY!]
    }
  }
};

export default config;
```

**Hardhat 读取流程：**

```typescript
// 1. Hardhat 启动时
const configPath = findConfigFile(); // 查找 hardhat.config.ts

// 2. TypeScript 编译配置文件
const configModule = require(configPath);

// 3. 获取配置对象
const config = configModule.default;

// 4. 验证配置
validateConfig(config);

// 5. 使用配置创建 HRE
const hre = createHRE(config);

// 6. 当脚本执行时，HRE 已经包含所有配置
hre.network.config.url // → Sepolia RPC URL
hre.network.config.accounts // → [你的私钥]
```

---

## 📦 Artifacts（编译产物）系统

### 什么是 Artifacts？

```typescript
// 编译后生成：
artifacts/
  contracts/
    StakePool.sol/
      StakePool.json ← 这就是 artifact
```

**StakePool.json 内容：**
```json
{
  "contractName": "StakePool",
  "abi": [
    {
      "type": "function",
      "name": "stake",
      "inputs": [
        {"name": "_pid", "type": "uint256"},
        {"name": "_amount", "type": "uint256"}
      ],
      "outputs": []
    },
    // ... 更多函数
  ],
  "bytecode": "0x608060405234801561001057600080fd5b50...",
  "deployedBytecode": "0x608060405234801561001057600080fd5b50...",
  "linkReferences": {},
  "deployedLinkReferences": {}
}
```

### Hardhat 如何使用 Artifacts？

```typescript
// 当你调用 getContractFactory
const StakePool = await ethers.getContractFactory("StakePool");

// Hardhat 做了：
const artifact = await artifacts.readArtifact("StakePool");
// 1. 在 artifacts/ 目录查找
// 2. 找到 artifacts/contracts/StakePool.sol/StakePool.json
// 3. 读取文件
// 4. 解析 JSON
// 5. 返回 { contractName, abi, bytecode, ... }

// 使用 artifact 创建工厂
const factory = new ContractFactory(
  artifact.abi,      // 用于调用函数
  artifact.bytecode, // 用于部署
  signer            // 用于签名交易
);
```

---

## 🎓 核心概念总结

### 1. Hardhat 是一个任务运行器

```
npx hardhat [任务] [参数]
            ↓
       执行任务脚本
```

### 2. HRE 是核心

```
所有功能都通过 HRE 访问：
- ethers（部署、交互）
- network（网络信息）
- artifacts（编译产物）
- config（配置信息）
```

### 3. 插件扩展功能

```
hardhat-ethers 插件：
- 添加 ethers 到 HRE
- 提供 getSigners、getContractFactory 等
- 自动配置网络连接
```

### 4. TypeScript 实时编译

```
ts-node：
- 运行时编译 TypeScript
- 无需手动构建
- 支持类型检查
```

### 5. 全局注入

```
脚本可以直接使用：
import { ethers } from "hardhat";

因为 Hardhat 将 HRE 注入到模块系统
```

---

## 🔄 完整数据流

```
用户命令
  ↓
npx hardhat run scripts/deploy.ts --network sepolia
  ↓
┌─────────────────────────────────────┐
│ Hardhat 核心                        │
├─────────────────────────────────────┤
│ 1. 读取 hardhat.config.ts          │
│ 2. 加载插件                         │
│ 3. 创建 HRE                         │
│ 4. 设置网络（Sepolia）             │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ hardhat-ethers 插件                 │
├─────────────────────────────────────┤
│ 1. 创建 Provider（连接 Sepolia）   │
│ 2. 创建 Signer（使用私钥）         │
│ 3. 注入 ethers 到 HRE              │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ ts-node                             │
├─────────────────────────────────────┤
│ 1. 编译 deploy.ts                   │
│ 2. 执行 JavaScript                  │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ 你的脚本                            │
├─────────────────────────────────────┤
│ const [deployer] =                  │
│   await ethers.getSigners();        │
│      ↓                               │
│ 使用 HRE 中的 ethers                │
│      ↓                               │
│ 已经配置好连接到 Sepolia            │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ ethers.js                           │
├─────────────────────────────────────┤
│ 1. 创建交易                         │
│ 2. 用私钥签名                       │
│ 3. 发送到 Sepolia                   │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ Alchemy RPC                         │
├─────────────────────────────────────┤
│ 转发到 Sepolia 网络                 │
└─────────────────────────────────────┘
  ↓
┌─────────────────────────────────────┐
│ Sepolia 区块链                      │
├─────────────────────────────────────┤
│ 1. 验证交易                         │
│ 2. 执行合约                         │
│ 3. 返回结果                         │
└─────────────────────────────────────┘
  ↓
结果返回到你的脚本
```

---

## 💡 常见问题

### Q1: 为什么可以直接用 ethers 而不需要配置？

**答：**
```
因为 hardhat-ethers 插件已经：
1. 读取了网络配置
2. 创建了 Provider
3. 创建了 Signer
4. 注入到 HRE
5. 你的脚本通过 import 获取
```

### Q2: 为什么 --network 参数这么重要？

**答：**
```
它决定了：
- 连接哪个网络（本地/测试网/主网）
- 使用哪个 RPC URL
- 使用哪个账户
- 交易发送到哪里
```

### Q3: TypeScript 是如何被执行的？

**答：**
```
Hardhat 使用 ts-node：
1. 实时编译 TypeScript → JavaScript
2. 不需要手动 tsc 编译
3. 支持类型检查
4. 支持 tsconfig.json 配置
```

### Q4: 如果没有 --network 参数会怎样？

**答：**
```
使用默认网络（hardhat）：
- 自动启动内存中的本地网络
- 提供 10 个测试账户
- 非常快速
- 进程结束后数据丢失
```

---

## 🎯 实践建议

### 调试技巧

**1. 打印 HRE 内容：**
```typescript
import hre from "hardhat";

console.log("当前网络:", hre.network.name);
console.log("网络配置:", hre.network.config);
console.log("区块高度:", await hre.ethers.provider.getBlockNumber());
```

**2. 查看编译产物：**
```typescript
const artifact = await hre.artifacts.readArtifact("StakePool");
console.log("合约名:", artifact.contractName);
console.log("ABI 函数数量:", artifact.abi.length);
```

**3. 测试网络连接：**
```typescript
const network = await hre.ethers.provider.getNetwork();
console.log("网络名:", network.name);
console.log("Chain ID:", network.chainId);
```

---

## 📚 延伸阅读

- [BEGINNER_GUIDE.md](BEGINNER_GUIDE.md) - 基础概念
- [WORKFLOW_VISUAL.md](WORKFLOW_VISUAL.md) - 可视化流程
- [Hardhat 官方文档](https://hardhat.org/docs)
- [ethers.js 文档](https://docs.ethers.org/)

---

**现在你应该完全理解 Hardhat 如何与脚本交互了！** 🎉

---

*最后更新：2025年10月*

