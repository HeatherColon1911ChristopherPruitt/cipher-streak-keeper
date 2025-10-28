# CipherDays - Privacy-First Attendance Tracking with Zama FHE

A decentralized attendance tracking system built with Zama's Fully Homomorphic Encryption (FHE) technology. Track your attendance days with complete privacy - your data is encrypted on-chain and only you can decrypt it.

## Project Status: DEPLOYED & OPERATIONAL

**Smart Contract Deployed:** `0x41137F4B7b6FFac95D0C8ffA4c9613a7587cA3dB` (Sepolia)
**Frontend:** Production ready
**Documentation:** Complete

## Features

- **End-to-End Encryption**: All attendance data is encrypted using FHE before being stored on-chain
- **Private by Default**: Only you can decrypt and view your attendance records
- **Quick Check-in**: Instantly add 1 day to your attendance
- **Custom Check-in**: Add any number of days (0-65535) in a single transaction
- **On-Chain Verification**: All data is verifiable on Ethereum Sepolia testnet
- **MetaMask Integration**: Seamless wallet connection and transaction signing

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** with shadcn/ui components
- **Zama FHE SDK** (@zama-fhe/relayer-sdk v0.2.0)
- **ethers.js v6** for blockchain interaction

### Smart Contract
- **Solidity 0.8.24**
- **Zama fhEVM** (@fhevm/solidity v0.8.0+)
- **Sepolia Testnet** deployment
- **FHE Operations**: euint16 encrypted integers for attendance tracking

## Quick Start

### Prerequisites

- Node.js 22.x LTS (required for Hardhat)
- npm installed
- MetaMask wallet with Sepolia testnet configured
- Sepolia ETH for gas fees (get from [Sepolia Faucet](https://sepoliafaucet.com/))

### Using the Deployed Contract (Fastest)

The contract is already deployed! Just start using it:

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Open your browser and connect your wallet
# Visit: http://localhost:8080/
```

### Deploying Your Own Contract

If you want to deploy your own contract instance:

```bash
# 1. Install Hardhat dependencies
npm run deploy:install

# 2. Configure your private key
# Edit .env.hardhat and add your MetaMask private key

# 3. Use the automated deployment script
./deploy.sh

# Or deploy manually:
npm run deploy:compile
npm run deploy:sepolia

# 4. Update .env with your new contract address
```

### Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Compile smart contracts
npx hardhat compile

# Deploy to Sepolia
npx hardhat run scripts/deploy.ts --network sepolia
```

## Deployed Contract Information

**Contract Address (Sepolia):** `0x41137F4B7b6FFac95D0C8ffA4c9613a7587cA3dB`

View on Etherscan: https://sepolia.etherscan.io/address/0x41137F4B7b6FFac95D0C8ffA4c9613a7587cA3dB

The contract is already deployed and configured in `.env`. You can start using it immediately!

### Deploy Your Own Instance

If you prefer to deploy your own contract:

1. **Install dependencies:**
   ```bash
   npm run deploy:install
   ```

2. **Configure private key in `.env.hardhat`:**
   ```bash
   PRIVATE_KEY=your_private_key_without_0x_prefix
   ```

3. **Run deployment:**
   ```bash
   ./deploy.sh
   # Or manually:
   npx hardhat compile
   npx hardhat run scripts/deploy.ts --network sepolia
   ```

4. **Update `.env` with new address:**
   ```bash
   VITE_CONTRACT_ADDRESS=0x... # Your new contract address
   ```

## How It Works

### 1. Connect Wallet
Connect your MetaMask wallet and ensure you're on Sepolia testnet.

### 2. Add Attendance (Encrypted)
- **Quick Check-in**: Adds 1 day to your attendance
- **Custom Check-in**: Add any number between 0-65535

Process:
1. Frontend encrypts the value using Zama FHE SDK
2. Generates a zero-knowledge proof
3. Submits encrypted handle + proof to smart contract
4. Contract verifies and stores encrypted data on-chain

### 3. View Your Encrypted Handle
- Your encrypted attendance handle is displayed on the dashboard
- This encrypted data is stored on-chain
- Only you have permission to decrypt this data

## Architecture

```
┌─────────────────────────────────────────┐
│         Frontend (React + Vite)         │
│  - FHE SDK (Encryption/Decryption)      │
│  - ethers.js (Blockchain interaction)   │
└──────────────┬──────────────────────────┘
               │
               │ Encrypted data + Proof
               ↓
┌─────────────────────────────────────────┐
│    Smart Contract (Sepolia Testnet)     │
│  - SecretAttendance.sol                 │
│  - FHE.fromExternal() verification      │
│  - Encrypted storage (euint16)          │
└──────────────┬──────────────────────────┘
               │
               │ Coprocessor API
               ↓
┌─────────────────────────────────────────┐
│      Zama FHE Coprocessor (KMS)         │
│  - Handles FHE operations               │
│  - Manages decryption requests          │
│  - Returns results via callbacks        │
└─────────────────────────────────────────┘
```

## Key Files

- [src/lib/fhe.ts](src/lib/fhe.ts) - FHE SDK initialization and encryption utilities
- [src/lib/contract.ts](src/lib/contract.ts) - Smart contract interaction functions
- [src/components/Dashboard.tsx](src/components/Dashboard.tsx) - Main application UI
- [contracts/index.sol](contracts/index.sol) - SecretAttendance smart contract

## Smart Contract Functions

```solidity
// Add encrypted attendance days
function addAttendance(
    externalEuint16 deltaExt,
    bytes calldata proof
) external returns (euint16 newTotal)

// Get your encrypted total handle
function getMyTotalHandle() external view returns (bytes32 handle)

// Contract version
function version() external pure returns (string memory)
```

## Security Features

1. **FHE Encryption**: Data is encrypted before leaving the browser
2. **Zero-Knowledge Proofs**: Validates encrypted data without revealing content
3. **ACL (Access Control List)**: Only the contract and owner can access encrypted values
4. **Client-Side Decryption**: Private keys never transmitted to servers
5. **EIP-712 Signatures**: Secure permission verification for decryption

## Common Issues & Solutions

### Issue: "FHE SDK not initialized"
**Solution**: Wait for the SDK to load (2-3 seconds on first load). Look for "Zama FHE SDK loaded from CDN" in console.

### Issue: "Wrong Network"
**Solution**: Switch to Sepolia testnet in MetaMask (Chain ID: 11155111)

### Issue: "Transaction Failed" or "insufficient funds"
**Solution**: Get Sepolia ETH from faucets:
- https://sepoliafaucet.com/
- https://www.alchemy.com/faucets/ethereum-sepolia

## Resources

- [Zama Documentation](https://docs.zama.ai/)
- [fhEVM Solidity Library](https://github.com/zama-ai/fhevm)
- [Relayer SDK Documentation](https://docs.zama.ai/fhevm/getting_started/relayer_sdk)
- [Sepolia Testnet Explorer](https://sepolia.etherscan.io/)

## License

MIT License - see LICENSE file for details

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
