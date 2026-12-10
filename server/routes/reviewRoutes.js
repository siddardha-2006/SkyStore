import express from 'express';
import {
  createReview,
  getProductReviews,
  getMyReviews,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../validators/validateRequest.js';
import { reviewValidator } from '../validators/productValidators.js';

const router = express.Router();

router.get('/my-reviews', protect, getMyReviews);
router.get('/:productId', getProductReviews);
router.post('/', protect, upload.array('images', 3), reviewValidator, validateRequest, createReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

export default router;
