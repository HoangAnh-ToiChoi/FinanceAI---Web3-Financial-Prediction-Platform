import { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import type { Portfolio, Holding, PortfolioSummary } from '../types/index.js';
import { prisma } from '../lib/prisma.js';

// Mock stock prices - in real app, fetch from yfinance/vnstock
const mockStockPrices: Record<string, number> = {
  VNM: 89000,
  VIC: 42000,
  HPG: 32000,
  AAPL: 185,
  GOOGL: 140,
  MSFT: 380,
  BTC: 65000,
  ETH: 3200,
  SOL: 145
};

const getCurrentPrice = (ticker: string): number => {
  return mockStockPrices[ticker.toUpperCase()] || 100;
};

const holdingToResponse = (h: { id: string; portfolioId: string; ticker: string; name: string; quantity: unknown; avgPrice: unknown; type: string; createdAt: Date; updatedAt: Date }, currentPrice: number): Holding => ({
  id: h.id,
  portfolioId: h.portfolioId,
  ticker: h.ticker,
  name: h.name,
  quantity: Number(h.quantity),
  avgPrice: Number(h.avgPrice),
  currentPrice,
  type: h.type as 'stock' | 'crypto',
  createdAt: h.createdAt,
  updatedAt: h.updatedAt
});

// Helper to calculate P&L
const calculatePnL = (holding: Holding): { pnl: number; pnlPercent: number } => {
  const currentValue = holding.currentPrice * holding.quantity;
  const costBasis = holding.avgPrice * holding.quantity;
  const pnl = currentValue - costBasis;
  const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
  return { pnl, pnlPercent };
};

/**
 * @swagger
 * /api/portfolios:
 *   get:
 *     summary: Get user's portfolios
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of portfolios
 */
export const getPortfolios = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userPortfolios = await prisma.portfolio.findMany({
      where: { userId: userId! },
      orderBy: { createdAt: 'desc' }
    });

    const data: Portfolio[] = userPortfolios.map(p => ({
      id: p.id,
      userId: p.userId,
      name: p.name,
      description: p.description ?? undefined,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    }));

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get portfolios error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get portfolios'
    });
  }
};

/**
 * @swagger
 * /api/portfolios:
 *   post:
 *     summary: Create a new portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Portfolio created
 */
export const createPortfolio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { name, description } = req.body;

    const portfolio = await prisma.portfolio.create({
      data: { userId: userId!, name, description: description ?? null }
    });

    const data: Portfolio = {
      id: portfolio.id,
      userId: portfolio.userId,
      name: portfolio.name,
      description: portfolio.description ?? undefined,
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt
    };

    res.status(201).json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Create portfolio error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create portfolio'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id:
 *   get:
 *     summary: Get portfolio by ID
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Portfolio details
 */
export const getPortfolio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    res.json({
      success: true,
      data: {
        id: portfolio.id,
        userId: portfolio.userId,
        name: portfolio.name,
        description: portfolio.description ?? undefined,
        createdAt: portfolio.createdAt,
        updatedAt: portfolio.updatedAt
      }
    });
  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get portfolio'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id:
 *   put:
 *     summary: Update portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Portfolio updated
 */
export const updatePortfolio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { name, description } = req.body;

    const existing = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    const portfolio = await prisma.portfolio.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description })
      }
    });

    res.json({
      success: true,
      data: {
        id: portfolio.id,
        userId: portfolio.userId,
        name: portfolio.name,
        description: portfolio.description ?? undefined,
        createdAt: portfolio.createdAt,
        updatedAt: portfolio.updatedAt
      }
    });
  } catch (error) {
    console.error('Update portfolio error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update portfolio'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id:
 *   delete:
 *     summary: Delete portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Portfolio deleted
 */
export const deletePortfolio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const existing = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    await prisma.portfolio.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Portfolio deleted'
    });
  } catch (error) {
    console.error('Delete portfolio error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete portfolio'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id/holdings:
 *   get:
 *     summary: Get holdings for a portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of holdings
 */
export const getHoldings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! },
      include: { holdings: true }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    const holdingsWithPrices = portfolio.holdings.map(h =>
      holdingToResponse(h, getCurrentPrice(h.ticker))
    );

    res.json({
      success: true,
      data: holdingsWithPrices
    });
  } catch (error) {
    console.error('Get holdings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get holdings'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id/holdings:
 *   post:
 *     summary: Add holding to portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ticker
 *               - name
 *               - quantity
 *               - price
 *               - type
 *             properties:
 *               ticker:
 *                 type: string
 *               name:
 *                 type: string
 *               quantity:
 *                 type: number
 *               price:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [stock, crypto]
 *     responses:
 *       201:
 *         description: Holding added
 */
export const addHolding = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { ticker, name, quantity, price, type } = req.body;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    const holding = await prisma.holding.create({
      data: {
        portfolioId: id,
        ticker: String(ticker).toUpperCase(),
        name: name ?? ticker,
        quantity: Number(quantity),
        avgPrice: Number(price),
        type: type ?? 'stock'
      }
    });

    const currentPrice = getCurrentPrice(holding.ticker);
    res.status(201).json({
      success: true,
      data: holdingToResponse(holding, currentPrice)
    });
  } catch (error) {
    console.error('Add holding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add holding'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id/holdings/:holdingId:
 *   put:
 *     summary: Update holding
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: holdingId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantity:
 *                 type: number
 *               price:
 *                 type: number
 *     responses:
 *       200:
 *         description: Holding updated
 */
export const updateHolding = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, holdingId } = req.params;
    const userId = req.user?.id;
    const { quantity, price } = req.body;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    const existing = await prisma.holding.findFirst({
      where: { id: holdingId, portfolioId: id }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Holding not found'
      });
      return;
    }

    const holding = await prisma.holding.update({
      where: { id: holdingId },
      data: {
        ...(quantity !== undefined && { quantity }),
        ...(price !== undefined && { avgPrice: price })
      }
    });

    res.json({
      success: true,
      data: holdingToResponse(holding, getCurrentPrice(holding.ticker))
    });
  } catch (error) {
    console.error('Update holding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update holding'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id/holdings/:holdingId:
 *   delete:
 *     summary: Delete holding
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: holdingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Holding deleted
 */
export const deleteHolding = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, holdingId } = req.params;
    const userId = req.user?.id;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    const holding = await prisma.holding.findFirst({
      where: { id: holdingId, portfolioId: id }
    });
    if (!holding) {
      res.status(404).json({
        success: false,
        error: 'Holding not found'
      });
      return;
    }

    await prisma.holding.delete({ where: { id: holdingId } });

    res.json({
      success: true,
      message: 'Holding deleted'
    });
  } catch (error) {
    console.error('Delete holding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete holding'
    });
  }
};

/**
 * @swagger
 * /api/portfolios/:id/summary:
 *   get:
 *     summary: Get portfolio summary with P&L
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Portfolio summary
 */
export const getPortfolioSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: userId! },
      include: { holdings: true }
    });
    if (!portfolio) {
      res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
      return;
    }

    let totalValue = 0;
    let totalCost = 0;

    const holdingsWithPnL = portfolio.holdings.map(h => {
      const qty = Number(h.quantity);
      const avg = Number(h.avgPrice);
      const currentPrice = getCurrentPrice(h.ticker);
      const value = currentPrice * qty;
      const cost = avg * qty;
      totalValue += value;
      totalCost += cost;

      return {
        ...holdingToResponse(h, currentPrice),
        pnl: value - cost,
        pnlPercent: cost > 0 ? ((value - cost) / cost) * 100 : 0
      };
    });

    const pnl = totalValue - totalCost;
    const pnlPercent = totalCost > 0 ? (pnl / totalCost) * 100 : 0;

    const summary: PortfolioSummary = {
      totalValue,
      totalCost,
      pnl,
      pnlPercent,
      holdings: holdingsWithPnL
    };

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Get portfolio summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get portfolio summary'
    });
  }
};
