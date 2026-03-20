import { Router } from 'express';
import { z } from 'zod';
import * as stockController from '../controllers/stock.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';

const router = Router();

const searchSchema = z.object({
  q: z.string().min(1)
});

const tickerSchema = z.object({
  ticker: z.string()
});

/**
 * @swagger
 * tags:
 *   name: Stocks
 *   description: Stock and crypto data endpoints
 */

router.get('/search', validateQuery(searchSchema), stockController.searchStocks);
router.get('/:ticker', optionalAuth, stockController.getStock);
router.get('/:ticker/history', optionalAuth, stockController.getStockHistory);
router.get('/:ticker/indicators', optionalAuth, stockController.getStockIndicators);

export default router;
