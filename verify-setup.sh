#!/bin/bash

# CipherDays Setup Verification Script
# Checks that all components are properly configured

echo "🔍 CipherDays Setup Verification"
echo "================================"
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check counter
PASS=0
FAIL=0

# Function to check status
check() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ PASS${NC}: $1"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: $1"
        ((FAIL++))
    fi
}

# 1. Check Node.js version
echo "📦 Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -eq 22 ]; then
    echo -e "${GREEN}✅ PASS${NC}: Node.js v$NODE_VERSION (required for Hardhat)"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  WARN${NC}: Node.js v$NODE_VERSION detected. Hardhat requires v22 LTS."
    echo "   Run: nvm install 22 && nvm use 22"
    ((FAIL++))
fi
echo ""

# 2. Check .env file
echo "📄 Checking .env configuration..."
if [ -f ".env" ]; then
    if grep -q "VITE_CONTRACT_ADDRESS=0xc8731edDf4b9ecFFe3eDE25B01D8398EAD52115d" .env; then
        echo -e "${GREEN}✅ PASS${NC}: Contract address configured correctly"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: Contract address missing or incorrect"
        ((FAIL++))
    fi

    if grep -q "VITE_SEPOLIA_CHAIN_ID=11155111" .env; then
        echo -e "${GREEN}✅ PASS${NC}: Sepolia chain ID configured"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: Sepolia chain ID missing"
        ((FAIL++))
    fi
else
    echo -e "${RED}❌ FAIL${NC}: .env file not found"
    ((FAIL++))
fi
echo ""

# 3. Check critical files
echo "📁 Checking project files..."
FILES=(
    "index.html"
    "src/lib/fhe.ts"
    "src/lib/contract.ts"
    "src/components/Dashboard.tsx"
    "contracts/index.sol"
    "hardhat.config.cjs"
    "scripts/deploy.ts"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅ PASS${NC}: $file exists"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: $file not found"
        ((FAIL++))
    fi
done
echo ""

# 4. Check dependencies
echo "📦 Checking npm dependencies..."
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✅ PASS${NC}: node_modules directory exists"
    ((PASS++))

    # Check specific packages
    if [ -d "node_modules/ethers" ]; then
        echo -e "${GREEN}✅ PASS${NC}: ethers.js installed"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: ethers.js not installed"
        ((FAIL++))
    fi

    if [ -d "node_modules/@zama-fhe" ]; then
        echo -e "${GREEN}✅ PASS${NC}: @zama-fhe/relayer-sdk installed"
        ((PASS++))
    else
        echo -e "${RED}❌ FAIL${NC}: @zama-fhe/relayer-sdk not installed"
        ((FAIL++))
    fi
else
    echo -e "${RED}❌ FAIL${NC}: node_modules not found. Run: npm install"
    ((FAIL++))
fi
echo ""

# 5. Check if dev server is running
echo "🌐 Checking dev server..."
if curl -s http://localhost:8081 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PASS${NC}: Dev server is running at http://localhost:8081/"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  INFO${NC}: Dev server not running. Start with: npm run dev"
fi
echo ""

# 6. Verify FHE SDK loading in index.html
echo "🔐 Checking FHE SDK configuration..."
if grep -q "window.relayerSDK = relayerSDK" index.html; then
    echo -e "${GREEN}✅ PASS${NC}: FHE SDK loading script present in index.html"
    ((PASS++))
else
    echo -e "${RED}❌ FAIL${NC}: FHE SDK loading script missing"
    ((FAIL++))
fi
echo ""

# 7. Check contract on Sepolia
echo "🔗 Checking deployed contract..."
CONTRACT_ADDRESS="0xc8731edDf4b9ecFFe3eDE25B01D8398EAD52115d"
ETHERSCAN_URL="https://sepolia.etherscan.io/address/$CONTRACT_ADDRESS"
echo "Contract Address: $CONTRACT_ADDRESS"
echo "Etherscan: $ETHERSCAN_URL"

# Try to verify contract exists (requires internet)
if command -v curl &> /dev/null; then
    RESPONSE=$(curl -s "https://ethereum-sepolia-rpc.publicnode.com" \
        -X POST \
        -H "Content-Type: application/json" \
        -d "{\"jsonrpc\":\"2.0\",\"method\":\"eth_getCode\",\"params\":[\"$CONTRACT_ADDRESS\",\"latest\"],\"id\":1}" \
        2>/dev/null)

    if echo "$RESPONSE" | grep -q '"result":"0x"' || [ -z "$RESPONSE" ]; then
        echo -e "${YELLOW}⚠️  WARN${NC}: Unable to verify contract on-chain (network issue or contract not found)"
    else
        echo -e "${GREEN}✅ PASS${NC}: Contract exists on Sepolia"
        ((PASS++))
    fi
else
    echo -e "${YELLOW}⚠️  INFO${NC}: curl not available, skipping on-chain verification"
fi
echo ""

# Summary
echo "================================"
echo "📊 Verification Summary"
echo "================================"
echo -e "Passed: ${GREEN}$PASS${NC}"
echo -e "Failed: ${RED}$FAIL${NC}"
echo ""

if [ $FAIL -eq 0 ]; then
    echo -e "${GREEN}🎉 All checks passed! Your setup is ready.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Ensure dev server is running: npm run dev"
    echo "2. Open browser: http://localhost:8081/"
    echo "3. Connect MetaMask wallet"
    echo "4. Follow QUICK_START.md for usage instructions"
    echo ""
    exit 0
else
    echo -e "${RED}⚠️  Some checks failed. Please review the errors above.${NC}"
    echo ""
    echo "Common fixes:"
    echo "• Missing dependencies: npm install"
    echo "• Wrong Node version: nvm install 22 && nvm use 22"
    echo "• Missing .env: Check that .env file exists with correct contract address"
    echo ""
    echo "See TROUBLESHOOTING.md for detailed solutions."
    echo ""
    exit 1
fi
