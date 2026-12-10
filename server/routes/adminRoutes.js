import express from 'express';
import {
  getAdminDashboard,
  getAllUsers,
  toggleUserStatus,
  getAllMerchants,
  approveMerchant,
  rejectMerchant,
  suspendOrActivateMerchant,
  updateMerchantCommission,
  getAdminProducts,
  moderateProduct,
  getAdminOrders,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getTransactions,
  getAdminAnalytics,
  getPlatformSettings,
  updatePlatformSettings,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-status', toggleUserStatus);

router.get('/merchants', getAllMerchants);
router.put('/merchants/:id/approve', approveMerchant);
router.put('/merchants/:id/reject', rejectMerchant);
router.put('/merchants/:id/suspend', suspendOrActivateMerchant);
router.put('/merchants/:id/commission', updateMerchantCommission);

router.get('/products', getAdminProducts);
router.put('/products/:id/status', moderateProduct);

router.get('/orders', getAdminOrders);

router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

router.get('/transactions', getTransactions);
router.get('/analytics', getAdminAnalytics);
router.get('/settings', getPlatformSettings);
router.put('/settings', updatePlatformSettings);
router.get('/audit-logs', getAuditLogs);

export default router;
