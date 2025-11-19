import { Router } from 'express';
import { getDashboardStats, getStartupAnalytics, trackEvent } from '../controllers/analytics.controller';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/dashboard', getDashboardStats);
router.get('/startup/:id', validate([param('id').isUUID()]), getStartupAnalytics);
router.post(
  '/track',
  validate([
    body('event').notEmpty(),
    body('properties').optional().isObject()
  ]),
  trackEvent
);

export default router;
