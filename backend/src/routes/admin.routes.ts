import { Router } from 'express';
import { authorize } from '../middleware/auth';
import {
  getAdminStats,
  getAllUsers,
  updateUserRole,
  getAllStartups,
  featureStartup,
  approveTemplate,
  getSystemSettings,
  updateSystemSettings
} from '../controllers/admin.controller';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require ADMIN role
router.use(authorize('ADMIN', 'MODERATOR'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.put(
  '/users/:id/role',
  validate([
    param('id').isUUID(),
    body('role').isIn(['USER', 'ADMIN', 'MODERATOR'])
  ]),
  updateUserRole
);
router.get('/startups', getAllStartups);
router.put(
  '/startups/:id/feature',
  validate([param('id').isUUID()]),
  featureStartup
);
router.put(
  '/templates/:id/approve',
  validate([param('id').isUUID()]),
  approveTemplate
);
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);

export default router;
