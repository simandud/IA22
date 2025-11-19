import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validation';
import {
  createCheckoutSession,
  createPortalSession,
  getSubscriptionInfo,
  cancelSubscription,
  purchaseTemplate,
  getPurchaseHistory
} from '../controllers/payment.controller';

const router = Router();

// Create Stripe checkout session
router.post(
  '/checkout',
  validate([
    body('tier').isIn(['BASIC', 'PRO', 'ENTERPRISE']),
    body('interval').isIn(['monthly', 'yearly']).optional()
  ]),
  createCheckoutSession
);

// Create Stripe customer portal session
router.post('/portal', createPortalSession);

// Get subscription info
router.get('/subscription', getSubscriptionInfo);

// Cancel subscription
router.post('/subscription/cancel', cancelSubscription);

// Purchase template
router.post(
  '/purchase/template/:templateId',
  purchaseTemplate
);

// Get purchase history
router.get('/purchases', getPurchaseHistory);

export default router;
