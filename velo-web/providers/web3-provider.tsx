'use client';

import * as React from 'react';
import { WagmiProvider, createConfig, http, injected } from 'wagmi';
import { mainnet, polygon, optimism, arbitrum, base, sepolia } from 'wagmi/chains';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RainbowKitProvider, darkTheme, lightTheme } from '@rainbow-me/rainbowkit';
import { useTheme } from 'next-themes';

const queryClient = new QueryClient();

// Get WalletConnect project ID from environment
const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || 'YOUR_PROJECT_ID';

// Wagmi config using getDefaultConfig pattern
const config = createConfig({
  chains: [mainnet, polygon, optimism, arbitrum, base, sepolia],
  transports: {
    [mainnet.id]: http(),
    [polygon.id]: http(),
    [optimism.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
    [sepolia.id]: http(),
  },
  connectors: [
    injected(), // MetaMask, WalletConnect, etc.
  ],
});

interface Props {
  children: React.ReactNode;
}

export function Web3Provider({ children }: Props) {
  const { theme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </WagmiProvider>
    );
  }

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={theme === 'dark' ? darkTheme({
            accentColor: '#7c3aed',
            accentColorForeground: 'white',
            borderRadius: 'medium',
            fontStack: 'system',
            overlayBlur: 'small',
          }) : lightTheme({
            accentColor: '#7c3aed',
            accentColorForeground: 'white',
            borderRadius: 'medium',
            fontStack: 'system',
            overlayBlur: 'small',
          })}
          coolMode
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

// Re-export hooks from wagmi v2
// useChainId is deprecated - use useAccount().chain?.id instead
export {
  useAccount,
  useConnect,
  useDisconnect,
  useBalance,
  useSwitchChain,
  useChainId,
} from 'wagmi';

// Re-export RainbowKit components
export { ConnectButton, useConnectModal, useAccountModal } from '@rainbow-me/rainbowkit';

// Chain metadata for display
export const chainMeta = {
  [mainnet.id]: { name: 'Ethereum', symbol: 'ETH', explorer: 'https://etherscan.io' },
  [polygon.id]: { name: 'Polygon', symbol: 'MATIC', explorer: 'https://polygonscan.com' },
  [optimism.id]: { name: 'Optimism', symbol: 'ETH', explorer: 'https://optimistic.etherscan.io' },
  [arbitrum.id]: { name: 'Arbitrum', symbol: 'ETH', explorer: 'https://arbiscan.io' },
  [base.id]: { name: 'Base', symbol: 'ETH', explorer: 'https://basescan.org' },
  [sepolia.id]: { name: 'Sepolia', symbol: 'ETH', explorer: 'https://sepolia.etherscan.io' },
} as const;

export type ChainId = typeof mainnet.id | typeof polygon.id | typeof optimism.id | typeof arbitrum.id | typeof base.id | typeof sepolia.id;
