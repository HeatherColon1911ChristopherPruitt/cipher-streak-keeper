#!/bin/bash

# CipherDays 一键部署脚本
# 使用方法: ./deploy.sh

set -e  # 遇到错误立即退出

echo "🚀 CipherDays 自动部署脚本"
echo "================================"
echo ""

# 检查私钥是否已配置
if ! grep -q "PRIVATE_KEY=.*[a-f0-9]\{64\}" .env.hardhat 2>/dev/null; then
    echo "❌ 错误: 未找到有效的私钥配置"
    echo ""
    echo "请先配置私钥："
    echo "1. 编辑 .env.hardhat 文件"
    echo "2. 将 PRIVATE_KEY 设置为你的 MetaMask 私钥（不含0x前缀）"
    echo ""
    echo "示例："
    echo "  PRIVATE_KEY=abc123def456..."
    echo ""
    echo "然后重新运行: ./deploy.sh"
    exit 1
fi

echo "✅ 私钥配置已找到"
echo ""

# 步骤1: 安装Hardhat依赖
echo "📦 步骤 1/3: 安装 Hardhat 依赖..."
npm run deploy:install
echo "✅ 依赖安装完成"
echo ""

# 步骤2: 编译合约
echo "🔨 步骤 2/3: 编译智能合约..."
npm run deploy:compile
echo "✅ 合约编译完成"
echo ""

# 步骤3: 部署到Sepolia
echo "🚀 步骤 3/3: 部署到 Sepolia 测试网..."
npm run deploy:sepolia

echo ""
echo "================================"
echo "🎉 部署流程完成！"
echo ""
echo "📝 下一步："
echo "1. 复制上面输出的合约地址"
echo "2. 编辑 .env 文件，更新 VITE_CONTRACT_ADDRESS"
echo "3. 运行: npm run dev"
echo "4. 在浏览器中测试应用"
echo ""
echo "================================"
