import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateMerchantOrderStatus,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize, attachMerchant } from '../middleware/roleMiddleware.js';
import { paymentLimiter } from '../middleware/rateLimiters.js';
import { validateRequest } from '../validators/validateRequest.js';
import { createOrderValidator } from '../validators/orderValidators.js';

const router = express.Router();

router.use(protect);
router.post('/', paymentLimiter, createOrderValidator, validateRequest, createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelOrder);
router.put(
  '/:id/status',
  authorize('merchant', 'admin'),
  (req, res, next) => (req.user.role === 'merchant' ? attachMerchant(req, res, next) : next()),
  updateMerchantOrderStatus
);

export default router;
