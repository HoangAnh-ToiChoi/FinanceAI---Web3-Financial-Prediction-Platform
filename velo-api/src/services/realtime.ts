import { Server } from 'socket.io';

// Socket.IO instance - will be initialized with httpServer
let io: Server | null = null;

// In-memory store for connected users (for targeted notifications)
const connectedUsers = new Map<string, string>(); // socketId -> userId
const userSockets = new Map<string, Set<string>>(); // userId -> Set<socketId>

// Initialize Socket.IO with existing httpServer
export function initSocketIO(httpServer: ReturnType<typeof import('http').createServer>) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Socket.IO event handlers
  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // User authentication - link socket to user
    socket.on('authenticate', (userId: string) => {
      connectedUsers.set(socket.id, userId);
      
      if (!userSockets.has(userId)) {
        userSockets.set(userId, new Set());
      }
      userSockets.get(userId)?.add(socket.id);
      
      socket.join(`user:${userId}`);
      console.log(`User ${userId} authenticated on socket ${socket.id}`);
    });

    // Subscribe to stock updates for specific tickers
    socket.on('subscribe:stocks', (tickers: string[]) => {
      tickers.forEach((ticker) => {
        socket.join(`stock:${ticker}`);
      });
      console.log(`Socket ${socket.id} subscribed to stocks: ${tickers.join(', ')}`);
    });

    // Unsubscribe from stock updates
    socket.on('unsubscribe:stocks', (tickers: string[]) => {
      tickers.forEach((ticker) => {
        socket.leave(`stock:${ticker}`);
      });
    });

    // Subscribe to portfolio updates
    socket.on('subscribe:portfolio', (portfolioId: string) => {
      socket.join(`portfolio:${portfolioId}`);
    });

    // Subscribe to alerts
    socket.on('subscribe:alerts', () => {
      // Will be combined with user auth
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      const userId = connectedUsers.get(socket.id);
      if (userId) {
        userSockets.get(userId)?.delete(socket.id);
        if (userSockets.get(userId)?.size === 0) {
          userSockets.delete(userId);
        }
        connectedUsers.delete(socket.id);
      }
      console.log(`Client disconnected: ${socket.id}`);
    });

    // Ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong');
    });
  });

  return io;
}

// Types for real-time events
export interface StockUpdate {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: Date;
}

export interface AlertNotification {
  id: string;
  userId: string;
  ticker: string;
  condition: 'above' | 'below';
  targetPrice: number;
  currentPrice: number;
  triggered: boolean;
  timestamp: Date;
}

export interface PortfolioUpdate {
  portfolioId: string;
  userId: string;
  holdings: {
    ticker: string;
    value: number;
    change: number;
    changePercent: number;
  }[];
  totalValue: number;
  timestamp: Date;
}

export interface Web3Update {
  address: string;
  balance: number;
  tokens: {
    symbol: string;
    balance: number;
    value: number;
  }[];
  timestamp: Date;
}

// Broadcast stock price updates to subscribers
export function broadcastStockUpdate(update: StockUpdate): void {
  io?.to(`stock:${update.ticker}`).emit('stock:update', update);
}

// Broadcast to all connected clients
export function broadcastMarketUpdate(updates: StockUpdate[]): void {
  io?.emit('market:updates', updates);
}

// Send alert notification to specific user
export function sendAlertToUser(userId: string, alert: AlertNotification): void {
  io?.to(`user:${userId}`).emit('alert:triggered', alert);
}

// Send portfolio update to specific user
export function sendPortfolioUpdate(userId: string, update: PortfolioUpdate): void {
  io?.to(`user:${userId}`).emit('portfolio:update', update);
}

// Send Web3 wallet update to specific user
export function sendWeb3Update(userId: string, address: string, update: Web3Update): void {
  io?.to(`user:${userId}`).emit('web3:update', update);
}

// Get connected users count
export function getConnectedUsersCount(): number {
  return connectedUsers.size;
}

export function getIO(): Server | null {
  return io;
}
