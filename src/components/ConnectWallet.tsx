import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Wallet, Shield, Server } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ConnectWalletProps {
  onConnect: (address: string) => void;
}

export const ConnectWallet = ({ onConnect }: ConnectWalletProps) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [kmsStatus, setKmsStatus] = useState<'healthy' | 'degraded' | 'unknown'>('unknown');
  const [relayerStatus, setRelayerStatus] = useState<'healthy' | 'degraded' | 'unknown'>('unknown');

  useEffect(() => {
    // Simulate KMS/Relayer health check
    setTimeout(() => {
      setKmsStatus('healthy');
      setRelayerStatus('healthy');
    }, 1000);
  }, []);

  const connectWallet = async () => {
    setIsConnecting(true);
    
    try {
      if (typeof window.ethereum === 'undefined') {
        toast({
          title: 'Wallet Not Found',
          description: 'Please install MetaMask or another Web3 wallet.',
          variant: 'destructive',
        });
        setIsConnecting(false);
        return;
      }

      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      });

      const chainId = await window.ethereum.request({ 
        method: 'eth_chainId' 
      });

      // Sepolia testnet chainId is 0xaa36a7 (11155111 in decimal)
      if (chainId !== '0xaa36a7') {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0xaa36a7' }],
          });
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            toast({
              title: 'Network Not Found',
              description: 'Please add Sepolia testnet to your wallet.',
              variant: 'destructive',
            });
          }
          setIsConnecting(false);
          return;
        }
      }

      onConnect(accounts[0]);
      toast({
        title: 'Wallet Connected',
        description: `Connected to ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`,
      });
    } catch (error) {
      console.error('Error connecting wallet:', error);
      toast({
        title: 'Connection Failed',
        description: 'Failed to connect wallet. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-success';
      case 'degraded': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusDot = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-success';
      case 'degraded': return 'bg-destructive';
      default: return 'bg-muted-foreground';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-2xl bg-gradient-primary shadow-glow">
              <Shield className="w-12 h-12" />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-primary bg-clip-text text-transparent">
            CipherDays
          </h1>
          <p className="text-muted-foreground text-lg">
            Privacy-First Attendance Tracking
          </p>
        </div>

        <Card className="p-6 space-y-6 bg-gradient-card border-border/50 shadow-card">
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">System Status</h2>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-3">
                  <Server className="w-5 h-5 text-accent" />
                  <span className="font-medium">KMS Service</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${getStatusDot(kmsStatus)} animate-pulse`} />
                  <span className={`text-sm font-medium ${getStatusColor(kmsStatus)}`}>
                    {kmsStatus === 'unknown' ? 'Checking...' : kmsStatus.charAt(0).toUpperCase() + kmsStatus.slice(1)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-3">
                  <Server className="w-5 h-5 text-accent" />
                  <span className="font-medium">Relayer Service</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${getStatusDot(relayerStatus)} animate-pulse`} />
                  <span className={`text-sm font-medium ${getStatusColor(relayerStatus)}`}>
                    {relayerStatus === 'unknown' ? 'Checking...' : relayerStatus.charAt(0).toUpperCase() + relayerStatus.slice(1)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={connectWallet} 
              disabled={isConnecting}
              className="w-full bg-gradient-primary hover:opacity-90 shadow-glow"
              size="lg"
            >
              <Wallet className="mr-2 h-5 w-5" />
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </Button>
            
            <p className="text-xs text-muted-foreground text-center">
              Requires Sepolia testnet
            </p>
          </div>
        </Card>

        <Card className="p-4 bg-secondary/30 border-accent/20">
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-accent">Privacy First</p>
              <p className="text-muted-foreground">
                Your attendance data is encrypted on-chain. Only you can decrypt and view your records using your private key.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
