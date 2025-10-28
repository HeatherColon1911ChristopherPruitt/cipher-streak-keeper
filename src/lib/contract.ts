/**
 * Smart Contract Interaction Utilities
 * Handles interaction with SecretAttendance contract
 */

import { ethers, BrowserProvider, Contract, Signer } from 'ethers';

// Contract ABI for SecretAttendance
// Note: externalEuint16 is a custom type that maps to bytes32 in Solidity
// The proof is bytes, and addAttendance returns euint16 (which we don't need to capture)
export const SECRET_ATTENDANCE_ABI = [
  'function version() external pure returns (string memory)',
  'function addAttendance(bytes32 deltaExt, bytes calldata proof) external',
  'function getMyTotalHandle() external view returns (bytes32)',
  'event TotalUpdated(address indexed user, bytes32 totalHandle)'
] as const;

/**
 * Get the Ethereum provider from MetaMask
 */
export function getProvider(): BrowserProvider {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('MetaMask not installed');
  }
  return new ethers.BrowserProvider(window.ethereum);
}

/**
 * Get the signer from the provider
 */
export async function getSigner(): Promise<Signer> {
  const provider = getProvider();
  return await provider.getSigner();
}

/**
 * Get contract instance
 * @param contractAddress Contract address
 * @param signer Optional signer (for write operations)
 * @returns Contract instance
 */
export function getContract(
  contractAddress: string,
  signer?: Signer
): Contract {
  if (signer) {
    return new ethers.Contract(contractAddress, SECRET_ATTENDANCE_ABI, signer);
  }
  const provider = getProvider();
  return new ethers.Contract(contractAddress, SECRET_ATTENDANCE_ABI, provider);
}

/**
 * Check if user is connected to Sepolia testnet
 */
export async function checkNetwork(): Promise<boolean> {
  const provider = getProvider();
  const network = await provider.getNetwork();
  const sepoliaChainId = 11155111n;

  if (network.chainId !== sepoliaChainId) {
    console.warn('⚠️ Not on Sepolia testnet. Current chainId:', network.chainId);
    return false;
  }

  return true;
}

/**
 * Switch to Sepolia testnet
 */
export async function switchToSepolia(): Promise<void> {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('MetaMask not installed');
  }

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0xaa36a7' }], // Sepolia chainId in hex
    });
  } catch (error: any) {
    // If the chain has not been added to MetaMask
    if (error.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: '0xaa36a7',
            chainName: 'Sepolia Testnet',
            nativeCurrency: {
              name: 'Sepolia ETH',
              symbol: 'ETH',
              decimals: 18,
            },
            rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
            blockExplorerUrls: ['https://sepolia.etherscan.io'],
          },
        ],
      });
    } else {
      throw error;
    }
  }
}

/**
 * Call addAttendance function on the contract
 * @param contractAddress Contract address
 * @param encryptedHandle Encrypted euint16 handle
 * @param proof Input proof
 * @returns Transaction receipt
 */
export async function addAttendance(
  contractAddress: string,
  encryptedHandle: string,
  proof: string
): Promise<ethers.ContractTransactionReceipt | null> {
  const signer = await getSigner();
  const contract = getContract(contractAddress, signer);

  // Call the contract function
  const tx = await contract.addAttendance(encryptedHandle, proof);

  // Wait for transaction confirmation
  const receipt = await tx.wait();

  return receipt;
}

/**
 * Get the user's encrypted total handle
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @returns Encrypted handle as bytes32
 */
export async function getMyTotalHandle(
  contractAddress: string,
  userAddress: string
): Promise<string> {
  const provider = getProvider();
  const contract = getContract(contractAddress);

  // Call the view function
  const handle = await contract.getMyTotalHandle({ from: userAddress });

  return handle;
}

/**
 * Get contract version
 * @param contractAddress Contract address
 * @returns Version string
 */
export async function getContractVersion(
  contractAddress: string
): Promise<string> {
  const contract = getContract(contractAddress);
  const version = await contract.version();
  return version;
}

/**
 * Listen for TotalUpdated events
 * @param contractAddress Contract address
 * @param userAddress User address to filter
 * @param callback Callback function when event is emitted
 */
export function listenForTotalUpdated(
  contractAddress: string,
  userAddress: string,
  callback: (totalHandle: string) => void
): () => void {
  const contract = getContract(contractAddress);

  const filter = contract.filters.TotalUpdated(userAddress);

  const handler = (user: string, totalHandle: string) => {
    if (user.toLowerCase() === userAddress.toLowerCase()) {
      callback(totalHandle);
    }
  };

  contract.on(filter, handler);

  // Return cleanup function
  return () => {
    contract.off(filter, handler);
  };
}

/**
 * Format transaction error for user display
 */
export function formatTransactionError(error: any): string {
  if (error.code === 4001) {
    return 'Transaction rejected by user';
  }

  if (error.message?.includes('insufficient funds')) {
    return 'Insufficient ETH for gas fees';
  }

  if (error.message?.includes('execution reverted')) {
    return 'Transaction failed: Contract execution reverted';
  }

  return error.message || 'Transaction failed';
}

// Type declarations for window.ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}
