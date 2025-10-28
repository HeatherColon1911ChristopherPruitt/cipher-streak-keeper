import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Shield, Lock, Plus, Check, Loader2, AlertCircle, Calendar } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { initializeFHE, encryptUint16 } from '@/lib/fhe';
import {
  addAttendance,
  getMyTotalHandle,
  checkNetwork,
  switchToSepolia,
  formatTransactionError,
  listenForTotalUpdated
} from '@/lib/contract';

interface DashboardProps {
  walletAddress: string;
  onDisconnect: () => void;
}

type TransactionStatus = 'idle' | 'pending' | 'confirmed' | 'failed';

// Contract address - Replace with your deployed contract address
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';

export const Dashboard = ({ walletAddress, onDisconnect }: DashboardProps) => {
  const [encryptedHandle, setEncryptedHandle] = useState<string>('0x0000000000000000000000000000000000000000000000000000000000000000');
  const [customDays, setCustomDays] = useState('');
  const [txStatus, setTxStatus] = useState<TransactionStatus>('idle');
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize FHE SDK on mount
  useEffect(() => {
    const init = async () => {
      try {
        await initializeFHE();
        setIsInitialized(true);
        console.log('✅ FHE SDK initialized');
      } catch (error) {
        console.error('Failed to initialize FHE:', error);
        toast({
          title: 'Initialization Failed',
          description: 'Failed to initialize FHE SDK. Please refresh the page.',
          variant: 'destructive',
        });
      }
    };

    init();
  }, []);

  // Load encrypted handle on mount
  useEffect(() => {
    const loadHandle = async () => {
      if (!isInitialized) return;

      try {
        const handle = await getMyTotalHandle(CONTRACT_ADDRESS, walletAddress);
        console.log('📥 Loaded handle from contract:', handle);

        if (handle !== '0x0000000000000000000000000000000000000000000000000000000000000000') {
          console.log('✅ Found encrypted data on-chain');
          setEncryptedHandle(handle);
        } else {
          console.log('ℹ️  No encrypted data found yet. Please add attendance first.');
        }
      } catch (error) {
        console.error('Failed to load handle:', error);
      }
    };

    loadHandle();
  }, [isInitialized, walletAddress]);

  // Listen for TotalUpdated events
  useEffect(() => {
    if (!isInitialized) return;

    const cleanup = listenForTotalUpdated(CONTRACT_ADDRESS, walletAddress, (newHandle) => {
      console.log('Total updated:', newHandle);
      setEncryptedHandle(newHandle);
    });

    return cleanup;
  }, [isInitialized, walletAddress]);

  const handleQuickCheckIn = async () => {
    if (!isInitialized) {
      toast({
        title: 'Not Ready',
        description: 'FHE SDK is still initializing. Please wait.',
        variant: 'destructive',
      });
      return;
    }

    // Check network
    const isCorrectNetwork = await checkNetwork();
    if (!isCorrectNetwork) {
      try {
        await switchToSepolia();
      } catch (error) {
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Sepolia testnet',
          variant: 'destructive',
        });
        return;
      }
    }

    setTxStatus('pending');
    toast({
      title: 'Encrypting Data',
      description: 'Encrypting your attendance data...',
    });

    try {
      // Step 1: Encrypt the value (1 day)
      const { handle, proof } = await encryptUint16(CONTRACT_ADDRESS, walletAddress, 1);

      toast({
        title: 'Transaction Submitted',
        description: 'Submitting transaction to blockchain...',
      });

      // Step 2: Submit to contract
      const receipt = await addAttendance(CONTRACT_ADDRESS, handle, proof);

      if (receipt) {
        setTxStatus('confirmed');
        toast({
          title: 'Check-in Successful!',
          description: `Added 1 day. Transaction hash: ${receipt.hash.slice(0, 10)}...`,
        });

        // Reload the encrypted handle
        const newHandle = await getMyTotalHandle(CONTRACT_ADDRESS, walletAddress);
        setEncryptedHandle(newHandle);

        setTimeout(() => setTxStatus('idle'), 3000);
      }
    } catch (error: any) {
      console.error('Check-in failed:', error);
      setTxStatus('failed');
      toast({
        title: 'Check-in Failed',
        description: formatTransactionError(error),
        variant: 'destructive',
      });
      setTimeout(() => setTxStatus('idle'), 3000);
    }
  };

  const handleCustomCheckIn = async () => {
    const days = parseInt(customDays);
    if (isNaN(days) || days < 0 || days > 65535) {
      toast({
        title: 'Invalid Input',
        description: 'Please enter a number between 0 and 65535',
        variant: 'destructive',
      });
      return;
    }

    if (!isInitialized) {
      toast({
        title: 'Not Ready',
        description: 'FHE SDK is still initializing. Please wait.',
        variant: 'destructive',
      });
      return;
    }

    // Check network
    const isCorrectNetwork = await checkNetwork();
    if (!isCorrectNetwork) {
      try {
        await switchToSepolia();
      } catch (error) {
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Sepolia testnet',
          variant: 'destructive',
        });
        return;
      }
    }

    setTxStatus('pending');
    toast({
      title: 'Encrypting Data',
      description: `Encrypting ${days} days...`,
    });

    try {
      // Step 1: Encrypt the custom value
      const { handle, proof } = await encryptUint16(CONTRACT_ADDRESS, walletAddress, days);

      console.log('🔐 Encrypted data:', {
        handle: handle,
        handleType: typeof handle,
        handleLength: handle?.length,
        proof: proof.slice(0, 50) + '...',
        proofType: typeof proof,
        proofLength: proof?.length
      });

      toast({
        title: 'Transaction Submitted',
        description: 'Submitting transaction to blockchain...',
      });

      // Step 2: Submit to contract
      const receipt = await addAttendance(CONTRACT_ADDRESS, handle, proof);

      if (receipt) {
        setTxStatus('confirmed');
        setCustomDays('');
        toast({
          title: 'Check-in Successful!',
          description: `Added ${days} days. Transaction hash: ${receipt.hash.slice(0, 10)}...`,
        });

        // Reload the encrypted handle
        const newHandle = await getMyTotalHandle(CONTRACT_ADDRESS, walletAddress);
        setEncryptedHandle(newHandle);

        setTimeout(() => setTxStatus('idle'), 3000);
      }
    } catch (error: any) {
      console.error('Custom check-in failed:', error);
      setTxStatus('failed');
      toast({
        title: 'Check-in Failed',
        description: formatTransactionError(error),
        variant: 'destructive',
      });
      setTimeout(() => setTxStatus('idle'), 3000);
    }
  };

  const getTxStatusBadge = () => {
    switch (txStatus) {
      case 'pending':
        return (
          <Badge className="bg-accent/20 text-accent border-accent/30">
            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            Pending
          </Badge>
        );
      case 'confirmed':
        return (
          <Badge className="bg-success/20 text-success border-success/30">
            <Check className="w-3 h-3 mr-1" />
            Confirmed
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-destructive/20 text-destructive border-destructive/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-primary bg-clip-text text-transparent">
              CipherDays
            </h1>
            <p className="text-muted-foreground mt-1">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </p>
          </div>
          <Button variant="outline" onClick={onDisconnect}>
            Disconnect
          </Button>
        </div>

        {/* Encrypted Handle Card */}
        <Card className="p-6 bg-gradient-card border-border/50 shadow-card">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/20">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">Encrypted Total Handle</h2>
                  <p className="text-sm text-muted-foreground">On-chain encrypted storage</p>
                </div>
              </div>
              {getTxStatusBadge()}
            </div>

            <div className="p-4 rounded-lg bg-secondary/50 font-mono text-sm break-all">
              {encryptedHandle}
            </div>

            <div className="text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                This is your encrypted attendance data stored on-chain
              </p>
            </div>
          </div>
        </Card>

        {/* Check-in Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Quick Check-in */}
          <Card className="p-6 bg-gradient-card border-border/50 shadow-card">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/20">
                  <Plus className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Quick Check-in</h3>
                  <p className="text-sm text-muted-foreground">Add 1 day instantly</p>
                </div>
              </div>
              <Button 
                onClick={handleQuickCheckIn}
                disabled={txStatus === 'pending'}
                className="w-full bg-gradient-primary hover:opacity-90 shadow-glow"
                size="lg"
              >
                {txStatus === 'pending' ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-5 w-5" />
                    +1 Day
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Custom Check-in */}
          <Card className="p-6 bg-gradient-card border-border/50 shadow-card">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent/20">
                  <Calendar className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Custom Check-in</h3>
                  <p className="text-sm text-muted-foreground">Add specific days (0-65535)</p>
                </div>
              </div>
              <div className="space-y-3">
                <Input
                  type="number"
                  min="0"
                  max="65535"
                  placeholder="Enter number of days"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
                <Button 
                  onClick={handleCustomCheckIn}
                  disabled={txStatus === 'pending' || !customDays}
                  className="w-full bg-gradient-accent hover:opacity-90 shadow-accent-glow"
                  size="lg"
                >
                  {txStatus === 'pending' ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-5 w-5" />
                      Submit Check-in
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Privacy Notice */}
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex gap-3">
            <Lock className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-primary">End-to-End Encrypted</p>
              <p className="text-muted-foreground">
                Your attendance data is encrypted using your wallet's private key. Only you can decrypt and view your records.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
