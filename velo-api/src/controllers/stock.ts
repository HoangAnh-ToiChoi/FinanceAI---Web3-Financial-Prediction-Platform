import { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import type { Stock, StockSearchResult, StockHistory, StockIndicators } from '../types/index.js';

// Mock stock data - in real app, fetch from yfinance/vnstock
const mockStocks: Record<string, Stock> = {
  VNM: { ticker: 'VNM', name: 'Vinamilk', price: 89000, change: 1500, changePercent: 1.72, volume: 1250000, marketCap: 155000000000000, high: 89500, low: 87500, open: 87800, previousClose: 87500 },
  VIC: { ticker: 'VIC', name: 'Vingroup', price: 42000, change: -500, changePercent: -1.18, volume: 850000, marketCap: 98000000000000, high: 42800, low: 41500, open: 42500, previousClose: 42500 },
  HPG: { ticker: 'HPG', name: 'Hoa Phat Group', price: 32000, change: 800, changePercent: 2.56, volume: 2100000, marketCap: 86000000000000, high: 32500, low: 31000, open: 31200, previousClose: 31200 },
  AAPL: { ticker: 'AAPL', name: 'Apple Inc', price: 185.5, change: 2.3, changePercent: 1.25, volume: 52000000, marketCap: 2850000000000, high: 186.2, low: 182.8, open: 183.5, previousClose: 183.2 },
  GOOGL: { ticker: 'GOOGL', name: 'Alphabet Inc', price: 140.2, change: -1.5, changePercent: -1.06, volume: 18000000, marketCap: 1750000000000, high: 142.5, low: 139.8, open: 141.8, previousClose: 141.7 },
  MSFT: { ticker: 'MSFT', name: 'Microsoft Corp', price: 380.5, change: 5.2, changePercent: 1.38, volume: 22000000, marketCap: 2820000000000, high: 382.1, low: 375.9, open: 376.5, previousClose: 375.3 },
  NVDA: { ticker: 'NVDA', name: 'NVIDIA Corp', price: 875.3, change: 15.7, changePercent: 1.83, volume: 45000000, marketCap: 2150000000000, high: 880.2, low: 858.5, open: 860.2, previousClose: 859.6 },
  TSLA: { ticker: 'TSLA', name: 'Tesla Inc', price: 245.8, change: -8.2, changePercent: -3.23, volume: 95000000, marketCap: 780000000000, high: 255.2, low: 242.1, open: 254.5, previousClose: 254.0 }
};

// Mock crypto data
const mockCrypto: Record<string, Stock> = {
  BTC: { ticker: 'BTC', name: 'Bitcoin', price: 65250, change: 1250, changePercent: 1.95, volume: 28500000000, marketCap: 1280000000000, high: 66000, low: 63800, open: 64000, previousClose: 64000 },
  ETH: { ticker: 'ETH', name: 'Ethereum', price: 3250, change: 85, changePercent: 2.68, volume: 15200000000, marketCap: 390000000000, high: 3320, low: 3150, open: 3175, previousClose: 3165 },
  SOL: { ticker: 'SOL', name: 'Solana', price: 145.2, change: -3.8, changePercent: -2.55, volume: 2800000000, marketCap: 63000000000, high: 150.5, low: 142.8, open: 149.2, previousClose: 149.0 },
  LINK: { ticker: 'LINK', name: 'Chainlink', price: 14.2, change: 0.5, changePercent: 3.65, volume: 520000000, marketCap: 8200000000, high: 14.5, low: 13.6, open: 13.7, previousClose: 13.7 },
  PEPE: { ticker: 'PEPE', name: 'Pepe', price: 0.0000084, change: 0.000001, changePercent: 12.8, volume: 1200000000, marketCap: 3500000000, high: 0.0000092, low: 0.0000074, open: 0.0000075, previousClose: 0.0000074 }
};

// Search index
const searchIndex: StockSearchResult[] = [
  { ticker: 'VNM', name: 'Vinamilk', exchange: 'HOSE', type: 'stock' },
  { ticker: 'VIC', name: 'Vingroup', exchange: 'HOSE', type: 'stock' },
  { ticker: 'HPG', name: 'Hoa Phat Group', exchange: 'HOSE', type: 'stock' },
  { ticker: 'AAPL', name: 'Apple Inc', exchange: 'NASDAQ', type: 'stock' },
  { ticker: 'GOOGL', name: 'Alphabet Inc', exchange: 'NASDAQ', type: 'stock' },
  { ticker: 'MSFT', name: 'Microsoft Corp', exchange: 'NASDAQ', type: 'stock' },
  { ticker: 'NVDA', name: 'NVIDIA Corp', exchange: 'NASDAQ', type: 'stock' },
  { ticker: 'TSLA', name: 'Tesla Inc', exchange: 'NASDAQ', type: 'stock' },
  { ticker: 'BTC', name: 'Bitcoin', type: 'crypto' },
  { ticker: 'ETH', name: 'Ethereum', type: 'crypto' },
  { ticker: 'SOL', name: 'Solana', type: 'crypto' },
  { ticker: 'LINK', name: 'Chainlink', type: 'crypto' },
  { ticker: 'PEPE', name: 'Pepe', type: 'crypto' }
];

// Generate mock price history
const generateHistory = (ticker: string, days: number = 30) => {
  const stock = mockStocks[ticker.toUpperCase()] || mockCrypto[ticker.toUpperCase()];
  if (!stock) return { ticker, candles: [] };

  const candles = [];
  let currentPrice = stock.previousClose || stock.price * 0.95;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  for (let i = days; i >= 0; i--) {
    const time = Math.floor((now - i * dayMs) / 1000);
    const volatility = currentPrice * 0.03;
    const change = (Math.random() - 0.5) * volatility;
    const open = currentPrice;
    const close = currentPrice + change;
    const high = Math.max(open, close) + Math.random() * volatility * 0.5;
    const low = Math.min(open, close) - Math.random() * volatility * 0.5;
    const volume = Math.floor(Math.random() * 10000000) + 1000000;

    candles.push({ time, open, high, low, close, volume });
    currentPrice = close;
  }

  return { ticker: ticker.toUpperCase(), candles };
};

/**
 * @swagger
 * /api/stocks/search:
 *   get:
 *     summary: Search for stocks or crypto
 *     tags: [Stocks]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query
 *     responses:
 *       200:
 *         description: Search results
 */
export const searchStocks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
      return;
    }

    const query = q.toLowerCase();
    const results = searchIndex.filter(s =>
      s.ticker.toLowerCase().includes(query) ||
      s.name.toLowerCase().includes(query)
    ).slice(0, 10);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Search stocks error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search stocks'
    });
  }
};

/**
 * @swagger
 * /api/stocks/:ticker:
 *   get:
 *     summary: Get stock or crypto by ticker
 *     tags: [Stocks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticker
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stock data
 */
export const getStock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { ticker } = req.params;
    const upperTicker = ticker.toUpperCase();

    const stock = mockStocks[upperTicker] || mockCrypto[upperTicker];

    if (!stock) {
      res.status(404).json({
        success: false,
        error: 'Stock not found'
      });
      return;
    }

    res.json({
      success: true,
      data: stock
    });
  } catch (error) {
    console.error('Get stock error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get stock'
    });
  }
};

/**
 * @swagger
 * /api/stocks/:ticker/history:
 *   get:
 *     summary: Get stock price history
 *     tags: [Stocks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticker
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [1D, 1W, 1M, 3M, 1Y]
 *     responses:
 *       200:
 *         description: Price history
 */
export const getStockHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { ticker } = req.params;
    const { period = '1M' } = req.query;

    const periodDays: Record<string, number> = {
      '1D': 1,
      '1W': 7,
      '1M': 30,
      '3M': 90,
      '1Y': 365
    };

    const days = periodDays[period as string] || 30;
    const history = generateHistory(ticker, days);

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get stock history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get stock history'
    });
  }
};

/**
 * @swagger
 * /api/stocks/:ticker/indicators:
 *   get:
 *     summary: Get technical indicators
 *     tags: [Stocks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticker
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Technical indicators
 */
export const getStockIndicators = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { ticker } = req.params;
    const upperTicker = ticker.toUpperCase();

    const stock = mockStocks[upperTicker] || mockCrypto[upperTicker];

    if (!stock) {
      res.status(404).json({
        success: false,
        error: 'Stock not found'
      });
      return;
    }

    // Mock technical indicators
    const indicators: StockIndicators = {
      ticker: upperTicker,
      rsi: 45 + Math.random() * 30,
      macd: {
        line: -0.5 + Math.random() * 2,
        signal: -0.3 + Math.random() * 1.5,
        histogram: -0.2 + Math.random() * 0.8
      },
      sma: {
        ma20: stock.price * (0.95 + Math.random() * 0.1),
        ma50: stock.price * (0.90 + Math.random() * 0.15),
        ma200: stock.price * (0.85 + Math.random() * 0.2)
      },
      ema: {
        ema12: stock.price * (0.97 + Math.random() * 0.06),
        ema26: stock.price * (0.95 + Math.random() * 0.08)
      }
    };

    res.json({
      success: true,
      data: indicators
    });
  } catch (error) {
    console.error('Get stock indicators error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get stock indicators'
    });
  }
};
