import User from '../models/User.js';
import Merchant from '../models/Merchant.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import PlatformSetting from '../models/PlatformSetting.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { createNotification } from '../utils/notificationHelper.js';
import { sendEmail } from '../config/mailer.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalMerchants,
    pendingMerchants,
    totalProducts,
    totalOrders,
    revenueAgg,
    recentOrders,
    recentLogs,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Merchant.countDocuments({}),
    Merchant.countDocuments({ approvalStatus: 'pending' }),
    Product.countDocuments({ status: { $ne: 'archived' } }),
    Order.countDocuments({}),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' }, paymentStatus: { $ne: 'failed' } } },
      {
        $project: {
          totalAmount: 1,
          commissionTotal: { $sum: '$merchantOrders.commissionAmount' },
        },
      },
      {
        $group: {
          _id: null,
          gmv: { $sum: '$totalAmount' },
          platformRevenue: { $sum: '$commissionTotal' },
        },
      },
    ]),
    Order.find({})
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(8),
    AuditLog.find({})
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const gmv = revenueAgg[0]?.gmv || 0;
  const platformRevenue = Math.round((revenueAgg[0]?.platformRevenue || 0) * 100) / 100;

  return sendResponse(res, 200, 'Admin dashboard fetched', {
    stats: {
      totalCustomers,
      totalMerchants,
      pendingMerchants,
      totalProducts,
      totalOrders,
      gmv,
      platformRevenue,
    },
    recentOrders,
    recentLogs,
  });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  return sendResponse(res, 200, 'Users fetched', { users });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  user.isActive = !user.isActive;
  await user.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    targetType: 'User',
    targetId: user._id,
    details: { email: user.email, isActive: user.isActive },
    req,
  });

  return sendResponse(res, 200, `User ${user.isActive ? 'activated' : 'deactivated'}`, { user });
});

export const getAllMerchants = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.approvalStatus = req.query.status;

  const merchants = await Merchant.find(filter)
    .populate('userId', 'name email phone isActive')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Merchants fetched', { merchants });
});

export const approveMerchant = asyncHandler(async (req, res) => {
  const merchant = await Merchant.findById(req.params.id).populate('userId', 'email name');
  if (!merchant) throw new ApiError(404, 'Merchant not found');

  merchant.approvalStatus = 'approved';
  merchant.rejectionReason = '';
  await merchant.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'MERCHANT_APPROVED',
    targetType: 'Merchant',
    targetId: merchant._id,
    details: { storeName: merchant.storeName },
    req,
  });

  await createNotification({
    userId: merchant.userId._id,
    title: 'Store Approved',
    message: `Congratulations! ${merchant.storeName} has been approved to sell on SKY STORE.`,
    type: 'merchant',
    link: '/merchant',
  });

  await sendEmail({
    to: merchant.userId.email,
    subject: 'SKY STORE — Your Merchant Store is Approved!',
    html: `<h2>Welcome to SKY STORE, ${merchant.storeName}!</h2><p>Your seller account is now active. You can begin adding products.</p>`,
  }).catch(() => {});

  return sendResponse(res, 200, 'Merchant approved', { merchant });
});

export const rejectMerchant = asyncHandler(async (req, res) => {
  const { reason = 'Application did not meet marketplace criteria' } = req.body || {};
  const merchant = await Merchant.findById(req.params.id).populate('userId', 'email name');
  if (!merchant) throw new ApiError(404, 'Merchant not found');

  merchant.approvalStatus = 'rejected';
  merchant.rejectionReason = reason;
  await merchant.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'MERCHANT_REJECTED',
    targetType: 'Merchant',
    targetId: merchant._id,
    details: { storeName: merchant.storeName, reason },
    req,
  });

  await createNotification({
    userId: merchant.userId._id,
    title: 'Store Application Update',
    message: `${merchant.storeName} application was rejected: ${reason}`,
    type: 'merchant',
    link: '/merchant/settings',
  });

  return sendResponse(res, 200, 'Merchant rejected', { merchant });
});

export const suspendOrActivateMerchant = asyncHandler(async (req, res) => {
  const merchant = await Merchant.findById(req.params.id);
  if (!merchant) throw new ApiError(404, 'Merchant not found');

  const nextStatus = merchant.approvalStatus === 'suspended' ? 'approved' : 'suspended';
  merchant.approvalStatus = nextStatus;
  await merchant.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: nextStatus === 'suspended' ? 'MERCHANT_SUSPENDED' : 'MERCHANT_REACTIVATED',
    targetType: 'Merchant',
    targetId: merchant._id,
    details: { storeName: merchant.storeName },
    req,
  });

  await createNotification({
    userId: merchant.userId,
    title: `Store ${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'}`,
    message: `Your store ${merchant.storeName} status is now ${nextStatus}.`,
    type: 'merchant',
    link: '/merchant',
  });

  return sendResponse(res, 200, `Merchant ${nextStatus}`, { merchant });
});

export const updateMerchantCommission = asyncHandler(async (req, res) => {
  const { commissionRate } = req.body;
  const merchant = await Merchant.findById(req.params.id);
  if (!merchant) throw new ApiError(404, 'Merchant not found');

  merchant.commissionRate =
    commissionRate === '' || commissionRate === null ? null : Number(commissionRate);
  await merchant.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'MERCHANT_COMMISSION_UPDATED',
    targetType: 'Merchant',
    targetId: merchant._id,
    details: { storeName: merchant.storeName, commissionRate: merchant.commissionRate },
    req,
  });

  return sendResponse(res, 200, 'Merchant commission updated', { merchant });
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const products = await Product.find(filter)
    .populate('categoryId', 'name')
    .populate('merchantId', 'storeName approvalStatus')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, 'All products fetched', { products });
});

export const moderateProduct = asyncHandler(async (req, res) => {
  const { status, isFeatured, rejectionReason } = req.body;
  const product = await Product.findById(req.params.id).populate('merchantId', 'userId storeName');
  if (!product) throw new ApiError(404, 'Product not found');

  if (status) product.status = status;
  if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);
  if (rejectionReason !== undefined) product.rejectionReason = rejectionReason;
  await product.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'PRODUCT_MODERATED',
    targetType: 'Product',
    targetId: product._id,
    details: { name: product.name, status: product.status, isFeatured: product.isFeatured },
    req,
  });

  if (status && product.merchantId?.userId) {
    await createNotification({
      userId: product.merchantId.userId,
      title: `Product ${status}`,
      message: `Admin updated "${product.name}" status to ${status}.`,
      type: 'product',
      link: '/merchant/products',
    });
  }

  return sendResponse(res, 200, 'Product updated', { product });
});

export const getAdminOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.orderStatus = req.query.status;
  const orders = await Order.find(filter)
    .populate('customerId', 'name email phone')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, 'All orders fetched', { orders });
});

export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 });
  return sendResponse(res, 200, 'Coupons fetched', { coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const { code, description, discountType, discountValue, minimumOrderValue, maximumDiscount, expiryDate, usageLimit } = req.body;
  if (!code || !discountType || !discountValue || !expiryDate) {
    throw new ApiError(400, 'Code, discount type, value, and expiry date are required');
  }

  const coupon = await Coupon.create({
    code: code.trim().toUpperCase(),
    description: description || '',
    discountType,
    discountValue: Number(discountValue),
    minimumOrderValue: Number(minimumOrderValue) || 0,
    maximumDiscount: maximumDiscount ? Number(maximumDiscount) : null,
    expiryDate,
    usageLimit: Number(usageLimit) || 100,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'COUPON_CREATED',
    targetType: 'Coupon',
    targetId: coupon._id,
    details: { code: coupon.code },
    req,
  });

  return sendResponse(res, 201, 'Coupon created', { coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) throw new ApiError(404, 'Coupon not found');

  await recordAuditLog({
    actorId: req.user._id,
    action: 'COUPON_UPDATED',
    targetType: 'Coupon',
    targetId: coupon._id,
    details: { code: coupon.code, isActive: coupon.isActive },
    req,
  });

  return sendResponse(res, 200, 'Coupon updated', { coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  return sendResponse(res, 200, 'Coupon deleted');
});

export const getTransactions = asyncHandler(async (req, res) => {
  const payments = await Payment.find({})
    .populate('customerId', 'name email')
    .populate('orderId', 'orderNumber totalAmount orderStatus paymentStatus')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, 'Transactions fetched', { payments });
});

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const now = new Date();
  const sixMonths = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    sixMonths.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      month: d.toLocaleString('en-US', { month: 'short' }),
    });
  }

  const [orders, users, merchants, products] = await Promise.all([
    Order.find({}),
    User.find({ role: 'customer' }).select('createdAt'),
    Merchant.find({}).select('createdAt approvalStatus'),
    Product.find({ status: 'approved' }).populate('categoryId', 'name'),
  ]);

  const monthlyRevenueMap = new Map(
    sixMonths.map((m) => [m.key, { month: m.month, gmv: 0, commission: 0, orders: 0 }])
  );
  const customerGrowthMap = new Map(sixMonths.map((m) => [m.key, { month: m.month, customers: 0 }]));
  const merchantGrowthMap = new Map(sixMonths.map((m) => [m.key, { month: m.month, merchants: 0 }]));

  const orderStatusCounts = {
    pending: 0,
    processing: 0,
    partially_shipped: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  orders.forEach((o) => {
    orderStatusCounts[o.orderStatus] = (orderStatusCounts[o.orderStatus] || 0) + 1;
    if (o.orderStatus !== 'cancelled' && o.paymentStatus !== 'failed') {
      const dt = new Date(o.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyRevenueMap.has(key)) {
        const entry = monthlyRevenueMap.get(key);
        entry.gmv += o.totalAmount;
        entry.commission += o.merchantOrders.reduce((sum, m) => sum + (m.commissionAmount || 0), 0);
        entry.orders += 1;
      }
    }
  });

  users.forEach((u) => {
    const dt = new Date(u.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (customerGrowthMap.has(key)) customerGrowthMap.get(key).customers += 1;
  });

  merchants.forEach((m) => {
    const dt = new Date(m.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (merchantGrowthMap.has(key)) merchantGrowthMap.get(key).merchants += 1;
  });

  const catMap = new Map();
  products.forEach((p) => {
    const name = p.categoryId?.name || 'Other';
    catMap.set(name, (catMap.get(name) || 0) + 1);
  });

  return sendResponse(res, 200, 'Admin analytics fetched', {
    monthlyRevenue: Array.from(monthlyRevenueMap.values()),
    orderStats: Object.entries(orderStatusCounts).map(([status, count]) => ({ status, count })),
    customerGrowth: Array.from(customerGrowthMap.values()),
    merchantGrowth: Array.from(merchantGrowthMap.values()),
    categoryDistribution: Array.from(catMap.entries()).map(([name, value]) => ({ name, value })),
  });
});

export const getPlatformSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  return sendResponse(res, 200, 'Platform settings fetched', { settings });
});

export const updatePlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { ...req.body, updatedBy: req.user._id },
    { new: true, upsert: true, runValidators: true }
  );

  await recordAuditLog({
    actorId: req.user._id,
    action: 'PLATFORM_SETTINGS_UPDATED',
    targetType: 'PlatformSetting',
    targetId: settings._id,
    details: req.body,
    req,
  });

  return sendResponse(res, 200, 'Platform settings updated', { settings });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find({})
    .populate('actorId', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100);
  return sendResponse(res, 200, 'Audit logs fetched', { logs });
});
