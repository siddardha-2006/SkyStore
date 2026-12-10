import express from 'express';
import {
  register,
  login,
  logout,
  getMe,
  refreshAccessToken,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../validators/validateRequest.js';
import { registerValidator, loginValidator, addressValidator } from '../validators/authValidators.js';

const router = express.Router();

router.post('/register', authLimiter, registerValidator, validateRequest, register);
router.post('/login', authLimiter, loginValidator, validateRequest, login);
router.post('/logout', logout);
router.post('/refresh', refreshAccessToken);

router.get('/me', protect, getMe);
router.put('/profile', protect, upload.single('profileImage'), updateProfile);
router.post('/addresses', protect, addressValidator, validateRequest, addAddress);
router.put('/addresses/:addressId', protect, updateAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);

export default router;
