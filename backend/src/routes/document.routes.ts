import { Router } from 'express';
import { param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import {
  generateDocument,
  getDocuments,
  downloadDocument
} from '../controllers/document.controller';

const router = Router();

router.post(
  '/generate',
  validate([
    query('startupId').isUUID(),
    query('type').isIn(['PITCH_DECK', 'BUSINESS_PLAN', 'FINANCIAL_MODEL', 'MARKETING_PLAN', 'MVP_ROADMAP'])
  ]),
  generateDocument
);

router.get(
  '/',
  validate([query('startupId').isUUID()]),
  getDocuments
);

router.get(
  '/:id/download',
  validate([param('id').isUUID()]),
  downloadDocument
);

export default router;
