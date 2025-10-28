import { useState, useEffect } from 'react';
import { ConnectWallet } from '@/components/ConnectWallet';
import { Dashboard } from '@/components/Dashboard';

const Index = () => {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isCheckingConnection, setIsCheckingConnection] = useState(true);

  // Check if wallet is already connected on page load
  useEffect(() => {
    const checkConnection = async () => {
      if (typeof window.ethereum === 'undefined') {
        setIsCheckingConnection(false);
        return;
      }

      try {
        // Check if MetaMask is already connected
        const accounts = await window.ethereum.request({
          method: 'eth_accounts'
        });

        if (accounts && accounts.length > 0) {
          setWalletAddress(accounts[0]);
          console.log('🔗 Auto-reconnected to wallet:', accounts[0]);
        }
      } catch (error) {
        console.error('Failed to check wallet connection:', error);
      } finally {
        setIsCheckingConnection(false);
      }
    };

    checkConnection();

    // Listen for account changes
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          // User disconnected wallet
          setWalletAddress(null);
          console.log('👋 Wallet disconnected');
        } else if (accounts[0] !== walletAddress) {
          // User switched accounts
          setWalletAddress(accounts[0]);
          console.log('🔄 Switched to account:', accounts[0]);
        }
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);

      // Cleanup listener
      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      };
    }
  }, []);

  const handleConnect = (address: string) => {
    setWalletAddress(address);
  };

  const handleDisconnect = () => {
    setWalletAddress(null);
  };

  // Show loading while checking connection
  if (isCheckingConnection) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking wallet connection...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {!walletAddress ? (
        <ConnectWallet onConnect={handleConnect} />
      ) : (
        <Dashboard walletAddress={walletAddress} onDisconnect={handleDisconnect} />
      )}
    </>
  );
};

export default Index;
