// Mock database - in-memory store for development
// Replace with Sequelize/Prisma + PostgreSQL when database is available

import type { User, Portfolio, Holding, Alert } from '../types/index.js';

// In-memory stores
export const users: Map<string, User & { password: string }> = new Map();
export const portfolios: Map<string, Portfolio> = new Map();
export const holdings: Map<string, Holding> = new Map();
export const alerts: Map<string, Alert> = new Map();

// Seed demo data
const seedDemoData = () => {
  // Demo user
  const demoUserId = 'demo-user-1';
  users.set(demoUserId, {
    id: demoUserId,
    email: 'demo@velo.com',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5eWvqZYxCqN2', // password: demo123
    name: 'Demo User',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  });

  // Demo portfolio
  const demoPortfolioId = 'demo-portfolio-1';
  portfolios.set(demoPortfolioId, {
    id: demoPortfolioId,
    userId: demoUserId,
    name: 'My Portfolio',
    description: 'Main investment portfolio',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  });

  // Demo holdings
  const holdingsData = [
    { ticker: 'VNM', name: 'Vinamilk', quantity: 100, avgPrice: 85000, currentPrice: 89000, type: 'stock' as const },
    { ticker: 'VIC', name: 'Vingroup', quantity: 50, avgPrice: 45000, currentPrice: 42000, type: 'stock' as const },
    { ticker: 'HPG', name: 'Hoa Phat', quantity: 200, avgPrice: 28000, currentPrice: 32000, type: 'stock' as const },
    { ticker: 'AAPL', name: 'Apple Inc', quantity: 10, avgPrice: 175, currentPrice: 185, type: 'stock' as const },
    { ticker: 'BTC', name: 'Bitcoin', quantity: 0.5, avgPrice: 42000, currentPrice: 65000, type: 'crypto' as const }
  ];

  holdingsData.forEach((h, i) => {
    const id = `demo-holding-${i + 1}`;
    holdings.set(id, {
      id,
      portfolioId: demoPortfolioId,
      ticker: h.ticker,
      name: h.name,
      quantity: h.quantity,
      avgPrice: h.avgPrice,
      currentPrice: h.currentPrice,
      type: h.type,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01')
    });
  });

  // Demo alerts
  const alertsData = [
    { ticker: 'VNM', condition: 'above' as const, targetPrice: 90000, enabled: true },
    { ticker: 'AAPL', condition: 'below' as const, targetPrice: 170, enabled: true }
  ];

  alertsData.forEach((a, i) => {
    const id = `demo-alert-${i + 1}`;
    alerts.set(id, {
      id,
      userId: demoUserId,
      ticker: a.ticker,
      condition: a.condition,
      targetPrice: a.targetPrice,
      enabled: a.enabled,
      triggered: false,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01')
    });
  });
};

// Initialize seed data
seedDemoData();

export default {
  users,
  portfolios,
  holdings,
  alerts
};
