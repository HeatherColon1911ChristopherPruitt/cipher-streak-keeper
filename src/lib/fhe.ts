/**
 * FHE SDK Initialization and Encryption Utilities
 * Based on Zama FHE Complete Guide
 */

// Use global SDK from window instead of importing
declare global {
  interface Window {
    relayerSDK?: {
      initSDK: () => Promise<void>;
      createInstance: (config: any) => Promise<any>;
      SepoliaConfig: any;
    };
    relayerSDKLoaded?: Promise<boolean>;
  }
}

// Type for FHE instance
type FheInstance = any;

let fheInstance: FheInstance | null = null;

/**
 * Initialize FHE SDK (call once at app startup)
 * @returns Initialized FHE instance
 */
export async function initializeFHE(): Promise<FheInstance> {
  if (fheInstance) {
    console.log('✅ Using existing FHE instance');
    return fheInstance;
  }

  try {
    console.log('🔄 Starting FHE SDK initialization...');

    // Wait for SDK to load from CDN (with timeout)
    if (window.relayerSDKLoaded) {
      console.log('⏳ Waiting for SDK to load from CDN...');
      const sdkLoaded = await Promise.race([
        window.relayerSDKLoaded,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('SDK load timeout')), 10000)
        )
      ]);

      if (!sdkLoaded) {
        throw new Error('SDK failed to load from CDN');
      }
    }

    // Check if SDK is loaded
    if (!window.relayerSDK) {
      console.error('❌ window.relayerSDK is undefined');
      throw new Error('Zama FHE SDK not loaded. Please refresh the page.');
    }

    console.log('✅ SDK loaded, checking methods...');
    console.log('Available SDK methods:', Object.keys(window.relayerSDK));

    // Check if required methods exist
    if (typeof window.relayerSDK.initSDK !== 'function') {
      throw new Error('initSDK method not found in SDK');
    }

    if (typeof window.relayerSDK.createInstance !== 'function') {
      throw new Error('createInstance method not found in SDK');
    }

    // Step 1: Initialize WASM module
    console.log('🔄 Initializing WASM module...');
    await window.relayerSDK.initSDK();
    console.log('✅ WASM module initialized');

    // Step 2: Create FHE instance with Sepolia config
    console.log('🔄 Creating FHE instance with Sepolia config...');
    if (!window.relayerSDK.SepoliaConfig) {
      throw new Error('SepoliaConfig not found in SDK');
    }

    fheInstance = await window.relayerSDK.createInstance(window.relayerSDK.SepoliaConfig);
    console.log('✅ FHE SDK initialized successfully');

    return fheInstance;
  } catch (error) {
    console.error('❌ Failed to initialize FHE SDK:', error);
    console.error('Error details:', {
      hasWindow: typeof window !== 'undefined',
      hasRelayerSDK: !!window.relayerSDK,
      hasRelayerSDKLoaded: !!window.relayerSDKLoaded
    });
    throw error;
  }
}

/**
 * Get the current FHE instance
 */
export function getFHEInstance(): FheInstance | null {
  return fheInstance;
}

/**
 * Encrypt a single euint16 value
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @param value Value to encrypt (0-65535)
 * @returns Encrypted handle and proof
 */
export async function encryptUint16(
  contractAddress: string,
  userAddress: string,
  value: number
): Promise<{ handle: string; proof: string }> {
  const fhe = await initializeFHE();

  if (value < 0 || value > 65535) {
    throw new Error('Value must be between 0 and 65535 for euint16');
  }

  // CRITICAL: Ensure addresses are in checksum format for FHE proof verification
  // Import ethers dynamically to get getAddress function
  const { getAddress } = await import('ethers');
  const checksumContract = getAddress(contractAddress);
  const checksumUser = getAddress(userAddress);

  console.log('🔐 Encrypting uint16:', {
    value,
    contractAddress: checksumContract,
    userAddress: checksumUser,
    originalContract: contractAddress,
    originalUser: userAddress
  });

  // Create encrypted input with checksum addresses
  const input = fhe.createEncryptedInput(
    checksumContract as `0x${string}`,
    checksumUser as `0x${string}`
  );

  // Add the value as euint16
  input.add16(value);

  console.log('⏳ Calling encrypt()...');

  // Encrypt and generate proof
  const { handles, inputProof } = await input.encrypt();

  console.log('✅ Encryption complete (raw):', {
    handleType: typeof handles[0],
    handleIsUint8Array: handles[0] instanceof Uint8Array,
    proofType: typeof inputProof,
    proofIsUint8Array: inputProof instanceof Uint8Array
  });

  // Convert Uint8Array to hex string if needed
  const handleHex = handles[0] instanceof Uint8Array
    ? '0x' + Array.from(handles[0]).map(b => b.toString(16).padStart(2, '0')).join('')
    : handles[0];

  const proofHex = inputProof instanceof Uint8Array
    ? '0x' + Array.from(inputProof).map(b => b.toString(16).padStart(2, '0')).join('')
    : inputProof;

  console.log('✅ Converted to hex:', {
    handle: handleHex.slice(0, 20) + '...',
    handleLength: handleHex.length,
    proof: proofHex.slice(0, 20) + '...',
    proofLength: proofHex.length
  });

  return {
    handle: handleHex,
    proof: proofHex
  };
}

/**
 * Encrypt a single euint32 value
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @param value Value to encrypt
 * @returns Encrypted handle and proof
 */
export async function encryptUint32(
  contractAddress: string,
  userAddress: string,
  value: number
): Promise<{ handle: string; proof: string }> {
  const fhe = await initializeFHE();

  const input = fhe.createEncryptedInput(
    contractAddress as `0x${string}`,
    userAddress as `0x${string}`
  );

  input.add32(value);

  const { handles, inputProof } = await input.encrypt();

  return {
    handle: handles[0],
    proof: inputProof
  };
}

/**
 * Encrypt a single euint64 value
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @param value Value to encrypt (as bigint)
 * @returns Encrypted handle and proof
 */
export async function encryptUint64(
  contractAddress: string,
  userAddress: string,
  value: bigint
): Promise<{ handle: string; proof: string }> {
  const fhe = await initializeFHE();

  const input = fhe.createEncryptedInput(
    contractAddress as `0x${string}`,
    userAddress as `0x${string}`
  );

  input.add64(value);

  const { handles, inputProof } = await input.encrypt();

  return {
    handle: handles[0],
    proof: inputProof
  };
}

/**
 * Encrypt multiple values (batch encryption with shared proof)
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @param values Array of values with their types
 * @returns Array of handles and shared proof
 */
export async function encryptBatch(
  contractAddress: string,
  userAddress: string,
  values: Array<{ value: number | bigint; type: 'uint16' | 'uint32' | 'uint64' }>
): Promise<{ handles: string[]; proof: string }> {
  const fhe = await initializeFHE();

  const input = fhe.createEncryptedInput(
    contractAddress as `0x${string}`,
    userAddress as `0x${string}`
  );

  // Add all values in order
  for (const { value, type } of values) {
    switch (type) {
      case 'uint16':
        input.add16(Number(value));
        break;
      case 'uint32':
        input.add32(Number(value));
        break;
      case 'uint64':
        input.add64(BigInt(value));
        break;
    }
  }

  const { handles, inputProof } = await input.encrypt();

  return {
    handles,
    proof: inputProof
  };
}

/**
 * Decrypt encrypted data using EIP-712 signature (userDecrypt)
 * @param fheInstance FHE instance
 * @param contractAddress Contract address
 * @param userAddress User wallet address
 * @param encryptedHandle Encrypted data handle (bytes32)
 * @param type Data type
 * @returns Decrypted value
 */
export async function userDecrypt(
  fheInstance: FheInstance,
  contractAddress: string,
  userAddress: string,
  encryptedHandle: string,
  type: 'uint16' | 'uint32' | 'uint64' = 'uint16'
): Promise<number | bigint> {
  try {
    // Request user to sign EIP-712 message
    const decryptedValue = await fheInstance.userDecrypt(
      contractAddress as `0x${string}`,
      userAddress as `0x${string}`,
      encryptedHandle as `0x${string}`
    );

    // Parse based on type
    if (type === 'uint64') {
      return BigInt(decryptedValue);
    }
    return Number(decryptedValue);
  } catch (error) {
    console.error('❌ Decryption failed:', error);
    throw new Error('Failed to decrypt data. Please ensure you have permission.');
  }
}
