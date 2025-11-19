import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import {
  createTemplate,
  getTemplates,
  getTemplate,
  updateTemplate,
  deleteTemplate,
  reviewTemplate,
  getMyTemplates
} from '../controllers/template.controller';

const router = Router();

// Public routes
router.get('/', getTemplates);
router.get('/:id', validate([param('id').isUUID()]), getTemplate);

// Protected routes
router.post(
  '/',
  authenticate,
  validate([
    body('name').notEmpty(),
    body('description').notEmpty(),
    body('category').notEmpty(),
    body('content').isObject(),
    body('price').isInt({ min: 0 })
  ]),
  createTemplate
);

router.put(
  '/:id',
  authenticate,
  validate([param('id').isUUID()]),
  updateTemplate
);

router.delete(
  '/:id',
  authenticate,
  validate([param('id').isUUID()]),
  deleteTemplate
);

router.post(
  '/:id/review',
  authenticate,
  validate([
    param('id').isUUID(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('comment').optional()
  ]),
  reviewTemplate
);

router.get('/my/templates', authenticate, getMyTemplates);

export default router;
