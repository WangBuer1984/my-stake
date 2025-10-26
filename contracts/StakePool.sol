// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";

/**
 * @title StakePool
 * @dev 多池质押系统，支持原生币和 ERC20 代币质押
 */
contract StakePool is
    Initializable,
    AccessControlUpgradeable,
    PausableUpgradeable,
    UUPSUpgradeable,
    ReentrancyGuardUpgradeable
{
    using SafeERC20 for IERC20;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");

    // 质押池信息
    struct Pool {
        address stTokenAddress; // 质押代币地址，address(0) 表示原生币
        uint256 poolWeight; // 池权重
        uint256 lastRewardBlock; // 最后奖励区块
        uint256 accMetaNodePerST; // 每个质押代币累积的 MetaNode 数量（放大 1e12）
        uint256 stTokenAmount; // 池中总质押代币量
        uint256 minDepositAmount; // 最小质押金额
        uint256 unstakeLockedBlocks; // 解质押锁定区块数
    }

    // 解质押请求
    struct UnstakeRequest {
        uint256 amount; // 解质押数量
        uint256 unlockBlock; // 解锁区块
    }

    // 用户信息
    struct User {
        uint256 stAmount; // 用户质押的代币数量
        uint256 finishedMetaNode; // 已分配的 MetaNode 数量
        uint256 pendingMetaNode; // 待领取的 MetaNode 数量
        UnstakeRequest[] requests; // 解质押请求列表
    }

    // MetaNode 奖励代币
    IERC20 public metaNodeToken;

    // 每个区块产生的 MetaNode 数量
    uint256 public metaNodePerBlock;

    // 质押池数组
    Pool[] public pools;

    // 总权重
    uint256 public totalWeight;

    // 用户信息映射: poolId => user => UserInfo
    mapping(uint256 => mapping(address => User)) public users;

    // ========== 新增：时间窗口控制 ==========
    // 开始区块（奖励开始发放的区块）
    uint256 public startBlock;
    
    // 结束区块（奖励停止发放的区块）
    uint256 public endBlock;

    // ========== 新增：细粒度暂停控制 ==========
    // 暂停质押
    bool public stakePaused;
    
    // 暂停解质押
    bool public unstakePaused;
    
    // 暂停提取
    bool public withdrawPaused;
    
    // 暂停领奖
    bool public claimPaused;

    // 事件
    event PoolAdded(
        uint256 indexed pid,
        address indexed stTokenAddress,
        uint256 poolWeight,
        uint256 minDepositAmount,
        uint256 unstakeLockedBlocks
    );
    event PoolUpdated(
        uint256 indexed pid,
        uint256 poolWeight,
        uint256 minDepositAmount,
        uint256 unstakeLockedBlocks
    );
    event Staked(address indexed user, uint256 indexed pid, uint256 amount);
    event Unstaked(address indexed user, uint256 indexed pid, uint256 amount);
    event UnstakeRequested(
        address indexed user,
        uint256 indexed pid,
        uint256 amount,
        uint256 unlockBlock
    );
    event RewardClaimed(
        address indexed user,
        uint256 indexed pid,
        uint256 amount
    );
    event MetaNodePerBlockUpdated(uint256 newAmount);
    
    // ========== 新增事件 ==========
    event StartBlockUpdated(uint256 newStartBlock);
    event EndBlockUpdated(uint256 newEndBlock);
    event StakePaused();
    event StakeUnpaused();
    event UnstakePaused();
    event UnstakeUnpaused();
    event WithdrawPaused();
    event WithdrawUnpaused();
    event ClaimPaused();
    event ClaimUnpaused();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    // ========== 新增：细粒度暂停检查 modifier ==========
    modifier whenStakeNotPaused() {
        require(!stakePaused, "Stake is paused");
        _;
    }

    modifier whenUnstakeNotPaused() {
        require(!unstakePaused, "Unstake is paused");
        _;
    }

    modifier whenWithdrawNotPaused() {
        require(!withdrawPaused, "Withdraw is paused");
        _;
    }

    modifier whenClaimNotPaused() {
        require(!claimPaused, "Claim is paused");
        _;
    }

    /**
     * @dev 初始化合约
     * @param _metaNodeToken MetaNode 代币地址
     * @param _metaNodePerBlock 每个区块产生的 MetaNode 数量
     */
    function initialize(
        address _metaNodeToken,
        uint256 _metaNodePerBlock
    ) public initializer {
        __AccessControl_init();
        __Pausable_init();
        __UUPSUpgradeable_init();
        __ReentrancyGuard_init();

        require(_metaNodeToken != address(0), "Invalid token address");

        metaNodeToken = IERC20(_metaNodeToken);
        metaNodePerBlock = _metaNodePerBlock;

        // 默认时间窗口：立即开始，无结束时间
        startBlock = block.number;
        endBlock = type(uint256).max; // 使用最大值表示无限期

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(UPGRADER_ROLE, msg.sender);
    }

    /**
     * @dev 添加质押池
     */
    function addPool(
        address _stTokenAddress,
        uint256 _poolWeight,
        uint256 _minDepositAmount,
        uint256 _unstakeLockedBlocks
    ) external onlyRole(ADMIN_ROLE) {
        _massUpdatePools();

        uint256 lastRewardBlock = block.number;

        pools.push(
            Pool({
                stTokenAddress: _stTokenAddress,
                poolWeight: _poolWeight,
                lastRewardBlock: lastRewardBlock,
                accMetaNodePerST: 0,
                stTokenAmount: 0,
                minDepositAmount: _minDepositAmount,
                unstakeLockedBlocks: _unstakeLockedBlocks
            })
        );

        totalWeight += _poolWeight;

        emit PoolAdded(
            pools.length - 1,
            _stTokenAddress,
            _poolWeight,
            _minDepositAmount,
            _unstakeLockedBlocks
        );
    }

    /**
     * @dev 更新质押池配置
     */
    function updatePool(
        uint256 _pid,
        uint256 _poolWeight,
        uint256 _minDepositAmount,
        uint256 _unstakeLockedBlocks
    ) external onlyRole(ADMIN_ROLE) {
        require(_pid < pools.length, "Pool does not exist");

        _massUpdatePools();

        Pool storage pool = pools[_pid];
        totalWeight = totalWeight - pool.poolWeight + _poolWeight;
        pool.poolWeight = _poolWeight;
        pool.minDepositAmount = _minDepositAmount;
        pool.unstakeLockedBlocks = _unstakeLockedBlocks;

        emit PoolUpdated(
            _pid,
            _poolWeight,
            _minDepositAmount,
            _unstakeLockedBlocks
        );
    }

    /**
     * @dev 设置每个区块产生的 MetaNode 数量
     */
    function setMetaNodePerBlock(
        uint256 _metaNodePerBlock
    ) external onlyRole(ADMIN_ROLE) {
        _massUpdatePools();
        metaNodePerBlock = _metaNodePerBlock;
        emit MetaNodePerBlockUpdated(_metaNodePerBlock);
    }

    // ========== 新增：时间窗口管理函数 ==========
    
    /**
     * @dev 设置奖励开始区块
     * @param _startBlock 开始区块号
     */
    function setStartBlock(uint256 _startBlock) external onlyRole(ADMIN_ROLE) {
        require(_startBlock <= endBlock, "Start block must be <= end block");
        _massUpdatePools();
        startBlock = _startBlock;
        emit StartBlockUpdated(_startBlock);
    }

    /**
     * @dev 设置奖励结束区块
     * @param _endBlock 结束区块号
     */
    function setEndBlock(uint256 _endBlock) external onlyRole(ADMIN_ROLE) {
        require(startBlock <= _endBlock, "End block must be >= start block");
        _massUpdatePools();
        endBlock = _endBlock;
        emit EndBlockUpdated(_endBlock);
    }

    // ========== 新增：细粒度暂停管理函数 ==========
    
    /**
     * @dev 暂停质押功能
     */
    function pauseStake() external onlyRole(ADMIN_ROLE) {
        require(!stakePaused, "Stake already paused");
        stakePaused = true;
        emit StakePaused();
    }

    /**
     * @dev 恢复质押功能
     */
    function unpauseStake() external onlyRole(ADMIN_ROLE) {
        require(stakePaused, "Stake not paused");
        stakePaused = false;
        emit StakeUnpaused();
    }

    /**
     * @dev 暂停解质押功能
     */
    function pauseUnstake() external onlyRole(ADMIN_ROLE) {
        require(!unstakePaused, "Unstake already paused");
        unstakePaused = true;
        emit UnstakePaused();
    }

    /**
     * @dev 恢复解质押功能
     */
    function unpauseUnstake() external onlyRole(ADMIN_ROLE) {
        require(unstakePaused, "Unstake not paused");
        unstakePaused = false;
        emit UnstakeUnpaused();
    }

    /**
     * @dev 暂停提取功能
     */
    function pauseWithdraw() external onlyRole(ADMIN_ROLE) {
        require(!withdrawPaused, "Withdraw already paused");
        withdrawPaused = true;
        emit WithdrawPaused();
    }

    /**
     * @dev 恢复提取功能
     */
    function unpauseWithdraw() external onlyRole(ADMIN_ROLE) {
        require(withdrawPaused, "Withdraw not paused");
        withdrawPaused = false;
        emit WithdrawUnpaused();
    }

    /**
     * @dev 暂停领奖功能
     */
    function pauseClaim() external onlyRole(ADMIN_ROLE) {
        require(!claimPaused, "Claim already paused");
        claimPaused = true;
        emit ClaimPaused();
    }

    /**
     * @dev 恢复领奖功能
     */
    function unpauseClaim() external onlyRole(ADMIN_ROLE) {
        require(claimPaused, "Claim not paused");
        claimPaused = false;
        emit ClaimUnpaused();
    }

    /**
     * @dev 质押代币
     */
    function stake(
        uint256 _pid,
        uint256 _amount
    ) external payable nonReentrant whenNotPaused whenStakeNotPaused {
        require(_pid < pools.length, "Pool does not exist");
        Pool storage pool = pools[_pid];
        require(_amount >= pool.minDepositAmount, "Amount too low");

        _updatePool(_pid);

        User storage user = users[_pid][msg.sender];

        // 计算并更新待领取奖励
        if (user.stAmount > 0) {
            uint256 pending = (user.stAmount * pool.accMetaNodePerST) /
                1e12 -
                user.finishedMetaNode;
            if (pending > 0) {
                user.pendingMetaNode += pending;
            }
        }

        // 转移质押代币
        if (pool.stTokenAddress == address(0)) {
            // 原生币
            require(msg.value == _amount, "Incorrect ETH amount");
        } else {
            // ERC20
            require(msg.value == 0, "Should not send ETH");
            IERC20(pool.stTokenAddress).safeTransferFrom(
                msg.sender,
                address(this),
                _amount
            );
        }

        // 更新用户和池信息
        user.stAmount += _amount;
        pool.stTokenAmount += _amount;
        user.finishedMetaNode = (user.stAmount * pool.accMetaNodePerST) / 1e12;

        emit Staked(msg.sender, _pid, _amount);
    }

    /**
     * @dev 请求解除质押
     */
    function requestUnstake(
        uint256 _pid,
        uint256 _amount
    ) external nonReentrant whenNotPaused whenUnstakeNotPaused {
        require(_pid < pools.length, "Pool does not exist");
        require(_amount > 0, "Amount must be greater than 0");

        Pool storage pool = pools[_pid];
        User storage user = users[_pid][msg.sender];

        require(user.stAmount >= _amount, "Insufficient staked amount");

        _updatePool(_pid);

        // 计算并更新待领取奖励
        uint256 pending = (user.stAmount * pool.accMetaNodePerST) /
            1e12 -
            user.finishedMetaNode;
        if (pending > 0) {
            user.pendingMetaNode += pending;
        }

        // 创建解质押请求
        uint256 unlockBlock = block.number + pool.unstakeLockedBlocks;
        user.requests.push(UnstakeRequest(_amount, unlockBlock));

        // 更新用户和池信息
        user.stAmount -= _amount;
        pool.stTokenAmount -= _amount;
        user.finishedMetaNode = (user.stAmount * pool.accMetaNodePerST) / 1e12;

        emit UnstakeRequested(msg.sender, _pid, _amount, unlockBlock);
    }

    /**
     * @dev 提取已解锁的代币
     */
    function withdraw(uint256 _pid) external nonReentrant whenNotPaused whenWithdrawNotPaused {
        require(_pid < pools.length, "Pool does not exist");

        Pool storage pool = pools[_pid];
        User storage user = users[_pid][msg.sender];

        uint256 totalWithdraw = 0;
        uint256 i = 0;

        // 遍历解质押请求，提取已解锁的
        while (i < user.requests.length) {
            if (user.requests[i].unlockBlock <= block.number) {
                totalWithdraw += user.requests[i].amount;
                // 删除已处理的请求（将最后一个移到当前位置）
                user.requests[i] = user.requests[user.requests.length - 1];
                user.requests.pop();
            } else {
                i++;
            }
        }

        require(totalWithdraw > 0, "No unlocked tokens");

        // 转移代币
        if (pool.stTokenAddress == address(0)) {
            // 原生币
            (bool success, ) = msg.sender.call{value: totalWithdraw}("");
            require(success, "ETH transfer failed");
        } else {
            // ERC20
            IERC20(pool.stTokenAddress).safeTransfer(msg.sender, totalWithdraw);
        }

        emit Unstaked(msg.sender, _pid, totalWithdraw);
    }

    /**
     * @dev 领取奖励
     */
    function claimReward(uint256 _pid) external nonReentrant whenNotPaused whenClaimNotPaused {
        require(_pid < pools.length, "Pool does not exist");

        _updatePool(_pid);

        Pool storage pool = pools[_pid];
        User storage user = users[_pid][msg.sender];

        // 计算总奖励
        uint256 pending = (user.stAmount * pool.accMetaNodePerST) /
            1e12 -
            user.finishedMetaNode;
        uint256 totalReward = user.pendingMetaNode + pending;

        require(totalReward > 0, "No reward to claim");

        // 重置待领取奖励
        user.pendingMetaNode = 0;
        user.finishedMetaNode = (user.stAmount * pool.accMetaNodePerST) / 1e12;

        // 转移奖励
        metaNodeToken.safeTransfer(msg.sender, totalReward);

        emit RewardClaimed(msg.sender, _pid, totalReward);
    }

    /**
     * @dev 查询待领取的奖励（支持时间窗口）
     */
    function pendingReward(
        uint256 _pid,
        address _user
    ) external view returns (uint256) {
        require(_pid < pools.length, "Pool does not exist");

        Pool storage pool = pools[_pid];
        User storage user = users[_pid][_user];

        uint256 accMetaNodePerST = pool.accMetaNodePerST;
        uint256 stSupply = pool.stTokenAmount;

        if (block.number > pool.lastRewardBlock && stSupply != 0 && totalWeight != 0) {
            // ========== 新增：时间窗口处理 ==========
            uint256 fromBlock = pool.lastRewardBlock;
            uint256 toBlock = block.number;

            // 调整到有效时间窗口内
            if (fromBlock < startBlock) {
                fromBlock = startBlock;
            }
            if (toBlock > endBlock) {
                toBlock = endBlock;
            }

            // 只在有效范围内计算奖励
            if (fromBlock < toBlock) {
                uint256 blocks = toBlock - fromBlock;
                uint256 metaNodeReward = (blocks *
                    metaNodePerBlock *
                    pool.poolWeight) / totalWeight;
                accMetaNodePerST += (metaNodeReward * 1e12) / stSupply;
            }
        }

        uint256 pending = (user.stAmount * accMetaNodePerST) /
            1e12 -
            user.finishedMetaNode;
        return user.pendingMetaNode + pending;
    }

    /**
     * @dev 获取用户信息
     */
    function getUserInfo(
        uint256 _pid,
        address _user
    )
        external
        view
        returns (uint256 stAmount, uint256 pendingMetaNode, uint256 requestCount)
    {
        User storage user = users[_pid][_user];
        return (user.stAmount, user.pendingMetaNode, user.requests.length);
    }

    /**
     * @dev 获取用户的解质押请求
     */
    function getUserRequests(
        uint256 _pid,
        address _user
    ) external view returns (UnstakeRequest[] memory) {
        return users[_pid][_user].requests;
    }

    /**
     * @dev 获取池数量
     */
    function poolLength() external view returns (uint256) {
        return pools.length;
    }

    /**
     * @dev 获取池信息
     */
    function getPoolInfo(
        uint256 _pid
    )
        external
        view
        returns (
            address stTokenAddress,
            uint256 poolWeight,
            uint256 lastRewardBlock,
            uint256 accMetaNodePerST,
            uint256 stTokenAmount,
            uint256 minDepositAmount,
            uint256 unstakeLockedBlocks
        )
    {
        require(_pid < pools.length, "Pool does not exist");
        Pool storage pool = pools[_pid];
        return (
            pool.stTokenAddress,
            pool.poolWeight,
            pool.lastRewardBlock,
            pool.accMetaNodePerST,
            pool.stTokenAmount,
            pool.minDepositAmount,
            pool.unstakeLockedBlocks
        );
    }

    /**
     * @dev 更新单个池的奖励（支持时间窗口）
     */
    function _updatePool(uint256 _pid) internal {
        Pool storage pool = pools[_pid];

        if (block.number <= pool.lastRewardBlock) {
            return;
        }

        uint256 stSupply = pool.stTokenAmount;
        if (stSupply == 0 || totalWeight == 0) {
            pool.lastRewardBlock = block.number;
            return;
        }

        // ========== 新增：时间窗口处理 ==========
        // 计算有效的奖励区块范围
        uint256 fromBlock = pool.lastRewardBlock;
        uint256 toBlock = block.number;

        // 调整到有效时间窗口内
        if (fromBlock < startBlock) {
            fromBlock = startBlock;
        }
        if (toBlock > endBlock) {
            toBlock = endBlock;
        }

        // 如果不在有效范围内，只更新区块号，不发放奖励
        if (fromBlock >= toBlock) {
            pool.lastRewardBlock = block.number;
            return;
        }

        // 计算有效区块数
        uint256 blocks = toBlock - fromBlock;
        uint256 metaNodeReward = (blocks * metaNodePerBlock * pool.poolWeight) /
            totalWeight;

        pool.accMetaNodePerST += (metaNodeReward * 1e12) / stSupply;
        pool.lastRewardBlock = block.number;
    }

    /**
     * @dev 更新所有池的奖励
     */
    function _massUpdatePools() internal {
        uint256 length = pools.length;
        for (uint256 pid = 0; pid < length; ++pid) {
            _updatePool(pid);
        }
    }

    /**
     * @dev 暂停合约
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev 恢复合约
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @dev 合约升级授权
     */
    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyRole(UPGRADER_ROLE) {}

    /**
     * @dev 接收原生币
     */
    receive() external payable {}
}



