import { Response } from 'express';
import type { Alert } from '../types/index.js';
import { prisma } from '../lib/prisma.js';
import type { AuthRequest } from '../middleware/auth.js';

const alertToResponse = (a: { id: string; userId: string; ticker: string; condition: string; targetPrice: unknown; enabled: boolean; triggered: boolean; triggeredAt: Date | null; createdAt: Date; updatedAt: Date }): Alert => ({
  id: a.id,
  userId: a.userId,
  ticker: a.ticker,
  condition: a.condition as 'above' | 'below',
  targetPrice: Number(a.targetPrice),
  enabled: a.enabled,
  triggered: a.triggered,
  triggeredAt: a.triggeredAt ?? undefined,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt
});

/**
 * @swagger
 * /api/alerts:
 *   get:
 *     summary: Get user's alerts
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of alerts
 */
export const getAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userAlerts = await prisma.alert.findMany({
      where: { userId: userId! },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: userAlerts.map(alertToResponse)
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get alerts'
    });
  }
};

/**
 * @swagger
 * /api/alerts:
 *   post:
 *     summary: Create a new alert
 *     tags: [Alerts]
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
 *               - condition
 *               - targetPrice
 *             properties:
 *               ticker:
 *                 type: string
 *               condition:
 *                 type: string
 *                 enum: [above, below]
 *               targetPrice:
 *                 type: number
 *     responses:
 *       201:
 *         description: Alert created
 */
export const createAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { ticker, condition, targetPrice } = req.body;

    const alert = await prisma.alert.create({
      data: {
        userId: userId!,
        ticker: String(ticker).toUpperCase(),
        condition: condition ?? 'above',
        targetPrice: Number(targetPrice),
        enabled: true
      }
    });

    res.status(201).json({
      success: true,
      data: alertToResponse(alert)
    });
  } catch (error) {
    console.error('Create alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create alert'
    });
  }
};

/**
 * @swagger
 * /api/alerts/:id:
 *   get:
 *     summary: Get alert by ID
 *     tags: [Alerts]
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
 *         description: Alert details
 */
export const getAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const alert = await prisma.alert.findFirst({
      where: { id, userId: userId! }
    });
    if (!alert) {
      res.status(404).json({
        success: false,
        error: 'Alert not found'
      });
      return;
    }

    res.json({
      success: true,
      data: alertToResponse(alert)
    });
  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get alert'
    });
  }
};

/**
 * @swagger
 * /api/alerts/:id:
 *   put:
 *     summary: Update alert
 *     tags: [Alerts]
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
 *               condition:
 *                 type: string
 *                 enum: [above, below]
 *               targetPrice:
 *                 type: number
 *               enabled:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Alert updated
 */
export const updateAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { condition, targetPrice, enabled } = req.body;

    const existing = await prisma.alert.findFirst({
      where: { id, userId: userId! }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Alert not found'
      });
      return;
    }

    const alert = await prisma.alert.update({
      where: { id },
      data: {
        ...(condition && { condition }),
        ...(targetPrice !== undefined && { targetPrice }),
        ...(enabled !== undefined && { enabled })
      }
    });

    res.json({
      success: true,
      data: alertToResponse(alert)
    });
  } catch (error) {
    console.error('Update alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update alert'
    });
  }
};

/**
 * @swagger
 * /api/alerts/:id:
 *   delete:
 *     summary: Delete alert
 *     tags: [Alerts]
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
 *         description: Alert deleted
 */
export const deleteAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const existing = await prisma.alert.findFirst({
      where: { id, userId: userId! }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Alert not found'
      });
      return;
    }

    await prisma.alert.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Alert deleted'
    });
  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete alert'
    });
  }
};

/**
 * @swagger
 * /api/alerts/:id/toggle:
 *   post:
 *     summary: Toggle alert enabled/disabled
 *     tags: [Alerts]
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
 *         description: Alert toggled
 */
export const toggleAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const existing = await prisma.alert.findFirst({
      where: { id, userId: userId! }
    });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Alert not found'
      });
      return;
    }

    const alert = await prisma.alert.update({
      where: { id },
      data: { enabled: !existing.enabled }
    });

    res.json({
      success: true,
      data: alertToResponse(alert)
    });
  } catch (error) {
    console.error('Toggle alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle alert'
    });
  }
};
