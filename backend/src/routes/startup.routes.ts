import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import {
  createStartup,
  getStartups,
  getStartup,
  updateStartup,
  deleteStartup,
  generateStartup,
  getStartupStatus,
  publishStartup,
  duplicateStartup,
  getStartupVersions,
  restoreVersion,
  exportStartup
} from '../controllers/startup.controller';
import { checkSubscription } from '../middleware/auth';

const router = Router();

// Create startup
router.post(
  '/',
  validate([
    body('industry').notEmpty(),
    body('problemStatement').notEmpty(),
    body('solution').notEmpty(),
    body('targetMarket').isArray(),
    body('goals').isArray()
  ]),
  createStartup
);

// Get all startups for user
router.get('/', getStartups);

// Get single startup
router.get('/:id', validate([param('id').isUUID()]), getStartup);

// Update startup
router.put('/:id', validate([param('id').isUUID()]), updateStartup);

// Delete startup
router.delete('/:id', validate([param('id').isUUID()]), deleteStartup);

// Generate startup with AI
router.post(
  '/:id/generate',
  validate([param('id').isUUID()]),
  generateStartup
);

// Get generation status
router.get(
  '/:id/status',
  validate([param('id').isUUID()]),
  getStartupStatus
);

// Publish startup
router.post(
  '/:id/publish',
  validate([param('id').isUUID()]),
  publishStartup
);

// Duplicate startup
router.post(
  '/:id/duplicate',
  validate([param('id').isUUID()]),
  checkSubscription(['PRO', 'ENTERPRISE']),
  duplicateStartup
);

// Get versions
router.get(
  '/:id/versions',
  validate([param('id').isUUID()]),
  checkSubscription(['PRO', 'ENTERPRISE']),
  getStartupVersions
);

// Restore version
router.post(
  '/:id/versions/:versionNumber/restore',
  validate([
    param('id').isUUID(),
    param('versionNumber').isInt()
  ]),
  checkSubscription(['PRO', 'ENTERPRISE']),
  restoreVersion
);

// Export startup
router.get(
  '/:id/export',
  validate([
    param('id').isUUID(),
    query('format').isIn(['json', 'pdf', 'zip'])
  ]),
  exportStartup
);

export default router;
