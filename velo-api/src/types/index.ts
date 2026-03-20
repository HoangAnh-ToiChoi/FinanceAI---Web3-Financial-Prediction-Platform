// User types
export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

// Portfolio types
export interface Portfolio {
  id: string;
  userId: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Holding {
  id: string;
  portfolioId: string;
  ticker: string;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  type: 'stock' | 'crypto';
  createdAt: Date;
  updatedAt: Date;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  pnl: number;
  pnlPercent: number;
  holdings: Holding[];
}

// Alert types
export interface Alert {
  id: string;
  userId: string;
  ticker: string;
  condition: 'above' | 'below';
  targetPrice: number;
  enabled: boolean;
  triggered: boolean;
  triggeredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Stock types
export interface Stock {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  high?: number;
  low?: number;
  open?: number;
  previousClose?: number;
}

export interface StockSearchResult {
  ticker: string;
  name: string;
  exchange?: string;
  type: 'stock' | 'crypto';
}

export interface StockHistory {
  ticker: string;
  candles: {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[];
}

export interface StockIndicators {
  ticker: string;
  rsi?: number;
  macd?: { line: number; signal: number; histogram: number };
  sma?: { ma20: number; ma50: number; ma200: number };
  ema?: { ema12: number; ema26: number };
}

// Web3 types
export interface CryptoToken {
  symbol: string;
  name: string;
  address?: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  rank?: number;
}

export interface WalletHolding {
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  icon?: string;
}

export interface Transaction {
  hash: string;
  type: 'send' | 'receive' | 'swap';
  token: string;
  amount: number;
  usdValue: number;
  timestamp: number;
  from?: string;
  to?: string;
}

// AI Prediction types
export interface AIPrediction {
  ticker: string;
  signal: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
  reason: string;
  predictions: {
    period: '7d' | '30d';
    predictedPrice: number;
    currentPrice: number;
    changePercent: number;
  }[];
  createdAt: Date;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
