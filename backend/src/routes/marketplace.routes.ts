import { Router } from 'express';
import { getPublicStartups, getFeaturedStartups, searchMarketplace } from '../controllers/marketplace.controller';

const router = Router();

// Public marketplace
router.get('/startups', getPublicStartups);
router.get('/featured', getFeaturedStartups);
router.get('/search', searchMarketplace);

export default router;
