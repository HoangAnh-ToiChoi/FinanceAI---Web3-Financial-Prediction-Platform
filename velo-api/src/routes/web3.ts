import { Router } from 'express';
import { z } from 'zod';
import * as web3Controller from '../controllers/web3.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateParams } from '../middleware/validate.js';

const router = Router();

const addressSchema = z.object({
  address: z.string()
});

const symbolSchema = z.object({
  symbol: z.string()
});

/**
 * @swagger
 * tags:
 *   name: Web3
 *   description: Web3 and crypto endpoints
 */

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
router.get('/trending', web3Controller.getTrending);

/**
 * @swagger
 * /api/web3/wallet/:address:
 *   get:
 *     summary: Get wallet holdings
 *     tags: [Web3]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet holdings
 */
router.get('/wallet/:address', validateParams(addressSchema), web3Controller.getWalletHoldings);

/**
 * @swagger
 * /api/web3/wallet/:address/transactions:
 *   get:
 *     summary: Get wallet transaction history
 *     tags: [Web3]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Transaction history
 */
router.get('/wallet/:address/transactions', validateParams(addressSchema), web3Controller.getWalletTransactions);

/**
 * @swagger
 * /api/web3/token/:symbol:
 *   get:
 *     summary: Get token price info
 *     tags: [Web3]
 *     responses:
 *       200:
 *         description: Token price data
 */
router.get('/token/:symbol', validateParams(symbolSchema), web3Controller.getTokenPrice);

export default router;
