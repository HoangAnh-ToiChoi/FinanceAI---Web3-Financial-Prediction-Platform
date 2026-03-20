import { Router } from 'express';
import { z } from 'zod';
import * as portfolioController from '../controllers/portfolio.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateParams } from '../middleware/validate.js';

const router = Router();

// Validation schemas
const createPortfolioSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional()
});

const updatePortfolioSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional()
});

const addHoldingSchema = z.object({
  ticker: z.string().min(1),
  name: z.string().min(1),
  quantity: z.number().positive(),
  price: z.number().positive(),
  type: z.enum(['stock', 'crypto'])
});

const updateHoldingSchema = z.object({
  quantity: z.number().positive().optional(),
  price: z.number().positive().optional()
});

const portfolioIdSchema = z.object({
  id: z.string()
});

const holdingIdSchema = z.object({
  id: z.string(),
  holdingId: z.string()
});

/**
 * @swagger
 * tags:
 *   name: Portfolio
 *   description: Portfolio management endpoints
 */

router.use(authenticate);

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
router.get('/', portfolioController.getPortfolios);

/**
 * @swagger
 * /api/portfolios:
 *   post:
 *     summary: Create a new portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Portfolio created
 */
router.post('/', validate(createPortfolioSchema), portfolioController.createPortfolio);

/**
 * @swagger
 * /api/portfolios/:id:
 *   get:
 *     summary: Get portfolio by ID
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Portfolio details
 */
router.get('/:id', validateParams(portfolioIdSchema), portfolioController.getPortfolio);

/**
 * @swagger
 * /api/portfolios/:id:
 *   put:
 *     summary: Update portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Portfolio updated
 */
router.put('/:id', validateParams(portfolioIdSchema), validate(updatePortfolioSchema), portfolioController.updatePortfolio);

/**
 * @swagger
 * /api/portfolios/:id:
 *   delete:
 *     summary: Delete portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Portfolio deleted
 */
router.delete('/:id', validateParams(portfolioIdSchema), portfolioController.deletePortfolio);

/**
 * @swagger
 * /api/portfolios/:id/holdings:
 *   get:
 *     summary: Get holdings for a portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of holdings
 */
router.get('/:id/holdings', validateParams(portfolioIdSchema), portfolioController.getHoldings);

/**
 * @swagger
 * /api/portfolios/:id/holdings:
 *   post:
 *     summary: Add holding to portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Holding added
 */
router.post('/:id/holdings', validateParams(portfolioIdSchema), validate(addHoldingSchema), portfolioController.addHolding);

/**
 * @swagger
 * /api/portfolios/:id/holdings/:holdingId:
 *   put:
 *     summary: Update holding
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Holding updated
 */
router.put('/:id/holdings/:holdingId', validateParams(holdingIdSchema), validate(updateHoldingSchema), portfolioController.updateHolding);

/**
 * @swagger
 * /api/portfolios/:id/holdings/:holdingId:
 *   delete:
 *     summary: Delete holding
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Holding deleted
 */
router.delete('/:id/holdings/:holdingId', validateParams(holdingIdSchema), portfolioController.deleteHolding);

/**
 * @swagger
 * /api/portfolios/:id/summary:
 *   get:
 *     summary: Get portfolio summary with P&L
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Portfolio summary
 */
router.get('/:id/summary', validateParams(portfolioIdSchema), portfolioController.getPortfolioSummary);

export default router;
