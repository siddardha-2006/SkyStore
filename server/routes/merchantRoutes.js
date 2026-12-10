import express from 'express';
import {
  registerMerchant,
  getPublicMerchants,
  getMerchantStorefront,
  updateMerchantProfile,
  getMerchantDashboard,
  getMerchantOrders,
  getMerchantAnalytics,
} from '../controllers/merchantController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize, attachMerchant } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

router.post('/register', authLimiter, upload.single('logo'), registerMerchant);
router.get('/', getPublicMerchants);

// Authenticated merchant routes (must come before /:id)
router.get('/dashboard', protect, authorize('merchant'), attachMerchant, getMerchantDashboard);
router.get('/orders', protect, authorize('merchant'), attachMerchant, getMerchantOrders);
router.get('/analytics', protect, authorize('merchant'), attachMerchant, getMerchantAnalytics);
router.put(
  '/profile',
  protect,
  authorize('merchant'),
  attachMerchant,
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  updateMerchantProfile
);

// Public merchant storefront
router.get('/:id', getMerchantStorefront);

export default router;
