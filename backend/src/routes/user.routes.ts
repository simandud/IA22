import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validation';
import {
  updateProfile,
  updatePreferences,
  getNotifications,
  markNotificationRead,
  getActivityLog,
  createApiKey,
  getApiKeys,
  deleteApiKey
} from '../controllers/user.controller';

const router = Router();

// Profile
router.put(
  '/profile',
  validate([
    body('firstName').optional().trim(),
    body('lastName').optional().trim(),
    body('username').optional().trim()
  ]),
  updateProfile
);

// Preferences
router.put('/preferences', updatePreferences);

// Notifications
router.get('/notifications', getNotifications);
router.put(
  '/notifications/:id/read',
  validate([param('id').isUUID()]),
  markNotificationRead
);

// Activity log
router.get('/activity', getActivityLog);

// API Keys
router.post(
  '/api-keys',
  validate([body('name').notEmpty()]),
  createApiKey
);
router.get('/api-keys', getApiKeys);
router.delete(
  '/api-keys/:id',
  validate([param('id').isUUID()]),
  deleteApiKey
);

export default router;
