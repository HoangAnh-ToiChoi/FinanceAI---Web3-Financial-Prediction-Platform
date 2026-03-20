import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { callAIService } from '../services/aiService.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';

const router = Router();

const predictionSchema = z.object({
  ticker: z.string().min(1).max(10),
  days: z.number().min(1).max(90).optional().default(30),
  model_type: z.enum(['lstm', 'gru', 'ensemble']).optional().default('lstm')
});

const trainSchema = z.object({
  ticker: z.string().min(1).max(10),
  epochs: z.number().min(1).max(500).optional().default(50),
  batch_size: z.number().min(1).max(256).optional().default(32)
});

/**
 * @swagger
 * tags:
 *   name: AI Prediction
 *   description: LSTM-based stock prediction endpoints
 */

/**
 * @swagger
 * /api/ai/predict:
 *   post:
 *     summary: Predict stock prices
 *     tags: [AI Prediction]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ticker
 *             properties:
 *               ticker:
 *                 type: string
 *                 description: Stock ticker symbol (e.g., AAPL)
 *               days:
 *                 type: number
 *                 description: Number of days to predict
 *               model_type:
 *                 type: string
 *                 enum: [lstm, gru, ensemble]
 *     responses:
 *       200:
 *         description: Prediction results
 *       404:
 *         description: Ticker not found
 */
router.post('/predict', authenticate, validate(predictionSchema), async (req: Request, res: Response) => {
  try {
    const { ticker, days, model_type } = req.body;
    const prediction = await callAIService('/api/prediction/predict', {
      ticker: ticker.toUpperCase(),
      days,
      model_type
    });
    res.json(prediction);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/ai/indicators/{ticker}:
 *   get:
 *     summary: Get technical indicators
 *     tags: [AI Prediction]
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
router.get('/indicators/:ticker', async (req: Request, res: Response) => {
  try {
    const { ticker } = req.params;
    const indicators = await callAIService(`/api/prediction/indicators/${ticker.toUpperCase()}`);
    res.json(indicators);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/ai/train:
 *   post:
 *     summary: Train LSTM model
 *     tags: [AI Prediction]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ticker
 *             properties:
 *               ticker:
 *                 type: string
 *               epochs:
 *                 type: number
 *               batch_size:
 *                 type: number
 *     responses:
 *       200:
 *         description: Training results
 */
router.post('/train', authenticate, validate(trainSchema), async (req: Request, res: Response) => {
  try {
    const { ticker, epochs, batch_size } = req.body;
    const result = await callAIService('/api/model/train', {
      ticker: ticker.toUpperCase(),
      epochs,
      batch_size
    });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/ai/models:
 *   get:
 *     summary: List trained models
 *     tags: [AI Prediction]
 *     responses:
 *       200:
 *         description: List of trained models
 */
router.get('/models', async (req: Request, res: Response) => {
  try {
    const models = await callAIService('/api/model/list');
    res.json(models);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/ai/info/{ticker}:
 *   get:
 *     summary: Get model info
 *     tags: [AI Prediction]
 *     parameters:
 *       - in: path
 *         name: ticker
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Model information
 */
router.get('/info/:ticker', async (req: Request, res: Response) => {
  try {
    const { ticker } = req.params;
    const info = await callAIService(`/api/prediction/info/${ticker.toUpperCase()}`);
    res.json(info);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
