import express from 'express';
import {
  getProducts,
  searchProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getMerchantOwnProducts,
} from '../controllers/productController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { authorize, attachMerchant, requireApprovedMerchant } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../validators/validateRequest.js';
import { productValidator } from '../validators/productValidators.js';

const router = express.Router();

router.get('/search', searchProducts);
router.get('/merchant/me', protect, authorize('merchant'), attachMerchant, getMerchantOwnProducts);
router.get('/', getProducts);
router.get('/:id', optionalAuth, getProductById);

router.post(
  '/',
  protect,
  authorize('merchant'),
  attachMerchant,
  requireApprovedMerchant,
  upload.array('images', 6),
  productValidator,
  validateRequest,
  createProduct
);

router.put(
  '/:id',
  protect,
  authorize('merchant', 'admin'),
  (req, res, next) => (req.user.role === 'merchant' ? attachMerchant(req, res, next) : next()),
  upload.array('images', 6),
  updateProduct
);

router.delete(
  '/:id',
  protect,
  authorize('merchant', 'admin'),
  (req, res, next) => (req.user.role === 'merchant' ? attachMerchant(req, res, next) : next()),
  deleteProduct
);

export default router;
