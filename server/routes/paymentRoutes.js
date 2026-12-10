import express from 'express';
import { verifyRazorpayPayment, handleRazorpayFailure } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { paymentLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

router.use(protect, paymentLimiter);
router.post('/razorpay/verify', verifyRazorpayPayment);
router.post('/razorpay/failure', handleRazorpayFailure);

export default router;
