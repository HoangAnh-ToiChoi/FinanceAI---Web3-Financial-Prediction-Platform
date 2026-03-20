import { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import type { CryptoToken, WalletHolding, Transaction } from '../types/index.js';

// Mock trending memecoins data (in real app, fetch from DexScreener API)
const trendingTokens: CryptoToken[] = [
  { rank: 1, symbol: 'PEPE', name: 'Pepe', price: 0.0000084, change24h: 12.8, volume24h: 1200000000, marketCap: 3500000000 },
  { rank: 2, symbol: 'DOGE', name: 'Dogecoin', price: 0.082, change24h: -3.4, volume24h: 890000000, marketCap: 11200000000 },
  { rank: 3, symbol: 'SHIB', name: 'Shiba Inu', price: 0.0000095, change24h: 6.2, volume24h: 650000000, marketCap: 5600000000 },
  { rank: 4, symbol: 'BONK', name: 'Bonk', price: 0.0000023, change24h: -8.1, volume24h: 320000000, marketCap: 1400000000 },
  { rank: 5, symbol: 'WIF', name: 'dogwifhat', price: 0.42, change24h: 15.3, volume24h: 210000000, marketCap: 420000000 },
  { rank: 6, symbol: 'MOG', name: 'Mog', price: 0.00000012, change24h: 5.2, volume24h: 180000000, marketCap: 52000000 },
  { rank: 7, symbol: 'BRETT', name: 'Brett', price: 0.038, change24h: 8.5, volume24h: 95000000, marketCap: 38000000 },
  { rank: 8, symbol: 'POPCAT', name: 'Popcat', price: 0.28, change24h: -2.1, volume24h: 45000000, marketCap: 28000000 },
  { rank: 9, symbol: 'GOAT', name: 'Goatseus Maximus', price: 0.18, change24h: 22.5, volume24h: 85000000, marketCap: 180000000 },
  { rank: 10, symbol: 'NEIRO', name: 'Neiro', price: 0.085, change24h: 18.2, volume24h: 65000000, marketCap: 85000000 }
];

// Mock wallet holdings
const mockWalletHoldings: WalletHolding[] = [
  { symbol: 'ETH', name: 'Ethereum', balance: 2.45, usdValue: 8120.5, icon: '⟠' },
  { symbol: 'BTC', name: 'Bitcoin', balance: 0.12, usdValue: 7890.0, icon: '₿' },
  { symbol: 'SOL', name: 'Solana', balance: 45.0, usdValue: 3150.0, icon: '◎' },
  { symbol: 'LINK', name: 'Chainlink', balance: 120, usdValue: 1680.0, icon: '⬡' },
  { symbol: 'PEPE', name: 'Pepe', balance: 5000000, usdValue: 420.5, icon: '🐸' }
];

// Mock transactions
const mockTransactions: Transaction[] = [
  { hash: '0xabc123def456', type: 'send', token: 'ETH', amount: -0.5, usdValue: -3250, timestamp: Date.now() - 86400000 * 1, from: '0x1a2B3c', to: '0x9i8J7k' },
  { hash: '0x123456789abc', type: 'receive', token: 'SOL', amount: 10.0, usdValue: 1450, timestamp: Date.now() - 86400000 * 2, from: '0x7g6H5i', to: '0x1a2B3c' },
  { hash: '0x789abcdef012', type: 'send', token: 'LINK', amount: -25.0, usdValue: -355, timestamp: Date.now() - 86400000 * 3, from: '0x1a2B3c', to: '0x4m3N2o' },
  { hash: '0xdef012345678', type: 'receive', token: 'BTC', amount: 0.02, usdValue: 1305, timestamp: Date.now() - 86400000 * 4, from: '0x5p4Q3r', to: '0x1a2B3c' }
];

/**
 * @swagger
 * /api/web3/trending:
 *   get:
 *     summary: Get trending memecoins
 *     tags: [Web3]
 *     responses:
 *       200:
 *         description: Trending tokens list
 */
export const getTrending = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.json({
      success: true,
      data: trendingTokens
    });
  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trending tokens'
    });
  }
};

/**
 * @swagger
 * /api/web3/wallet/:address:
 *   get:
 *     summary: Get wallet holdings
 *     tags: [Web3]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: address
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Wallet holdings
 */
export const getWalletHoldings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { address } = req.params;

    if (!address) {
      res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
      return;
    }

    // Calculate total USD value
    const totalUSD = mockWalletHoldings.reduce((sum, h) => sum + h.usdValue, 0);

    res.json({
      success: true,
      data: {
        address,
        tokens: mockWalletHoldings,
        totalUSD
      }
    });
  } catch (error) {
    console.error('Get wallet holdings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get wallet holdings'
    });
  }
};

/**
 * @swagger
 * /api/web3/wallet/:address/transactions:
 *   get:
 *     summary: Get wallet transaction history
 *     tags: [Web3]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: address
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Transaction history
 */
export const getWalletTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { address } = req.params;

    if (!address) {
      res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
      return;
    }

    res.json({
      success: true,
      data: mockTransactions
    });
  } catch (error) {
    console.error('Get wallet transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get wallet transactions'
    });
  }
};

/**
 * @swagger
 * /api/web3/token/:symbol:
 *   get:
 *     summary: Get token price info
 *     tags: [Web3]
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Token price data
 */
export const getTokenPrice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();

    const token = trendingTokens.find(t => t.symbol === upperSymbol);

    if (!token) {
      res.status(404).json({
        success: false,
        error: 'Token not found'
      });
      return;
    }

    res.json({
      success: true,
      data: token
    });
  } catch (error) {
    console.error('Get token price error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get token price'
    });
  }
};
