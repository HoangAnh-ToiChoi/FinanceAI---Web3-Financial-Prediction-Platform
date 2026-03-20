import { Router } from 'express';
import { z } from 'zod';
import * as alertController from '../controllers/alert.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateParams } from '../middleware/validate.js';

const router = Router();

// Validation schemas
const createAlertSchema = z.object({
  ticker: z.string().min(1),
  condition: z.enum(['above', 'below']),
  targetPrice: z.number().positive()
});

const updateAlertSchema = z.object({
  condition: z.enum(['above', 'below']).optional(),
  targetPrice: z.number().positive().optional(),
  enabled: z.boolean().optional()
});

const alertIdSchema = z.object({
  id: z.string()
});

/**
 * @swagger
 * tags:
 *   name: Alerts
 *   description: Price alert endpoints
 */

router.use(authenticate);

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
router.get('/', alertController.getAlerts);

/**
 * @swagger
 * /api/alerts:
 *   post:
 *     summary: Create a new alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Alert created
 */
router.post('/', validate(createAlertSchema), alertController.createAlert);

/**
 * @swagger
 * /api/alerts/:id:
 *   get:
 *     summary: Get alert by ID
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Alert details
 */
router.get('/:id', validateParams(alertIdSchema), alertController.getAlert);

/**
 * @swagger
 * /api/alerts/:id:
 *   put:
 *     summary: Update alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Alert updated
 */
router.put('/:id', validateParams(alertIdSchema), validate(updateAlertSchema), alertController.updateAlert);

/**
 * @swagger
 * /api/alerts/:id:
 *   delete:
 *     summary: Delete alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Alert deleted
 */
router.delete('/:id', validateParams(alertIdSchema), alertController.deleteAlert);

/**
 * @swagger
 * /api/alerts/:id/toggle:
 *   post:
 *     summary: Toggle alert enabled/disabled
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Alert toggled
 */
router.post('/:id/toggle', validateParams(alertIdSchema), alertController.toggleAlert);

export default router;
