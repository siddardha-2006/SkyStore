import mongoose from 'mongoose';
import User from '../models/User.js';
import Merchant from '../models/Merchant.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uniqueSlug } from '../utils/slugify.js';
import { uploadImageBuffer, deleteImage } from '../config/cloudinary.js';
import { signAccessToken, signRefreshToken, hashToken, refreshCookieOptions } from '../utils/tokenUtils.js';
import { createNotification } from '../utils/notificationHelper.js';
import { emitToAdmins } from '../config/socket.js';

const maskAccountNumber = (num = '') => {
  const clean = num.toString().replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.length <= 4) return clean;
  return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
};

export const registerMerchant = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    password,
    storeName,
    description,
    street,
    city,
    state,
    postalCode,
    country,
    gstin,
    accountHolderName,
    accountNumber,
    ifscCode,
    bankName,
    upiId,
  } = req.body;

  if (!name || !email || !phone || !password || !storeName || !street || !city || !state || !postalCode) {
    throw new ApiError(400, 'Please fill in all required merchant and business address fields');
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const settings = await PlatformSetting.findOne({ key: 'global' });
  if (settings?.gstinRequired && !gstin) {
    throw new ApiError(400, 'GSTIN is required by marketplace policy');
  }

  let logo = { url: '', publicId: '' };
  if (req.file) {
    logo = await uploadImageBuffer(req.file.buffer, 'sky-store/merchants', req.file.mimetype);
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    password,
    role: 'merchant',
  });

  const merchant = await Merchant.create({
    userId: user._id,
    storeName,
    storeSlug: uniqueSlug(storeName),
    description: description || '',
    logo,
    businessAddress: {
      street,
      city,
      state,
      postalCode,
      country: country || 'India',
    },
    gstin: gstin || '',
    bankDetails: {
      accountHolderName: accountHolderName || name,
      accountNumberMasked: maskAccountNumber(accountNumber),
      ifscCode: ifscCode || '',
      bankName: bankName || '',
      upiId: upiId || '',
    },
    approvalStatus: 'pending',
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const userWithTokens = await User.findById(user._id).select('+refreshTokens');
  userWithTokens.refreshTokens = [hashToken(refreshToken)];
  await userWithTokens.save();
  res.cookie('refreshToken', refreshToken, refreshCookieOptions());

  // Notify admins
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin._id,
        title: 'New Merchant Application',
        message: `${storeName} applied for a seller account and awaits approval.`,
        type: 'merchant',
        link: '/admin/approvals',
      })
    )
  );
  emitToAdmins('merchant:pending', { merchantId: merchant._id, storeName });

  return sendResponse(res, 201, 'Merchant application submitted for approval', {
    accessToken,
    refreshToken,
    user: user.toSafeJSON(),
    merchant,
  });
});

export const getPublicMerchants = asyncHandler(async (req, res) => {
  const limit = Math.min(24, Number(req.query.limit) || 8);
  const merchants = await Merchant.find({ approvalStatus: 'approved' })
    .sort({ rating: -1, totalSales: -1, createdAt: -1 })
    .limit(limit);

  const merchantIds = merchants.map((m) => m._id);
  const productCounts = await Product.aggregate([
    { $match: { merchantId: { $in: merchantIds }, status: 'approved' } },
    { $group: { _id: '$merchantId', count: { $sum: 1 } } },
  ]);

  const countMap = Object.fromEntries(productCounts.map((c) => [c._id.toString(), c.count]));
  const enriched = merchants.map((m) => ({
    ...m.toObject(),
    productCount: countMap[m._id.toString()] || 0,
  }));

  return sendResponse(res, 200, 'Featured merchants fetched', { merchants: enriched });
});

export const getMerchantStorefront = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { storeSlug: id };

  const merchant = await Merchant.findOne(query).select('-bankDetails');
  if (!merchant || merchant.approvalStatus !== 'approved') {
    throw new ApiError(404, 'Merchant storefront not found');
  }

  const productFilter = { merchantId: merchant._id, status: 'approved' };
  if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) {
    productFilter.categoryId = req.query.category;
  }

  const [products, reviews] = await Promise.all([
    Product.find(productFilter).populate('categoryId', 'name slug').sort({ soldCount: -1, createdAt: -1 }),
    Review.find({ merchantId: merchant._id })
      .populate('customerId', 'name profileImage')
      .populate('productId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(12),
  ]);

  const categoryMap = new Map();
  products.forEach((p) => {
    if (p.categoryId) categoryMap.set(p.categoryId._id.toString(), p.categoryId);
  });

  return sendResponse(res, 200, 'Storefront fetched', {
    merchant,
    products,
    categories: Array.from(categoryMap.values()),
    reviews,
  });
});

export const updateMerchantProfile = asyncHandler(async (req, res) => {
  const merchant = req.merchant;
  const {
    storeName,
    description,
    street,
    city,
    state,
    postalCode,
    country,
    gstin,
    accountHolderName,
    accountNumber,
    ifscCode,
    bankName,
    upiId,
  } = req.body;

  if (storeName) merchant.storeName = storeName;
  if (description !== undefined) merchant.description = description;
  if (gstin !== undefined) merchant.gstin = gstin;

  if (street || city || state || postalCode || country) {
    merchant.businessAddress = {
      street: street || merchant.businessAddress.street,
      city: city || merchant.businessAddress.city,
      state: state || merchant.businessAddress.state,
      postalCode: postalCode || merchant.businessAddress.postalCode,
      country: country || merchant.businessAddress.country || 'India',
    };
  }

  if (accountHolderName || accountNumber || ifscCode || bankName || upiId !== undefined) {
    merchant.bankDetails = {
      accountHolderName: accountHolderName ?? merchant.bankDetails.accountHolderName,
      accountNumberMasked: accountNumber
        ? maskAccountNumber(accountNumber)
        : merchant.bankDetails.accountNumberMasked,
      ifscCode: ifscCode ?? merchant.bankDetails.ifscCode,
      bankName: bankName ?? merchant.bankDetails.bankName,
      upiId: upiId ?? merchant.bankDetails.upiId,
    };
  }

  if (req.files?.logo?.[0]) {
    if (merchant.logo?.publicId) await deleteImage(merchant.logo.publicId);
    merchant.logo = await uploadImageBuffer(
      req.files.logo[0].buffer,
      'sky-store/merchants',
      req.files.logo[0].mimetype
    );
  }
  if (req.files?.banner?.[0]) {
    if (merchant.banner?.publicId) await deleteImage(merchant.banner.publicId);
    merchant.banner = await uploadImageBuffer(
      req.files.banner[0].buffer,
      'sky-store/merchants',
      req.files.banner[0].mimetype
    );
  }

  await merchant.save();
  return sendResponse(res, 200, 'Store settings updated', { merchant });
});

export const getMerchantDashboard = asyncHandler(async (req, res) => {
  const merchantId = req.merchant._id;

  const [products, orders] = await Promise.all([
    Product.find({ merchantId }),
    Order.find({ 'merchantOrders.merchantId': merchantId }).sort({ createdAt: -1 }),
  ]);

  const totalProducts = products.filter((p) => p.status !== 'archived').length;
  const lowStockProducts = products.filter(
    (p) => p.status === 'approved' && p.stock <= (p.lowStockThreshold ?? 5)
  );
  const bestSellingProducts = [...products]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 5)
    .map((p) => ({
      _id: p._id,
      name: p.name,
      soldCount: p.soldCount,
      stock: p.stock,
      price: p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price,
      image: p.images?.[0]?.url || '',
    }));

  let totalSales = 0;
  let totalCommission = 0;
  let netRevenue = 0;
  let pendingOrders = 0;
  let completedOrders = 0;

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const monthlyMap = new Map();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    monthlyMap.set(key, { month: label, revenue: 0, net: 0, orders: 0 });
  }

  let currentMonthRevenue = 0;
  let prevMonthRevenue = 0;

  orders.forEach((order) => {
    const slice = order.merchantOrders.find((m) => m.merchantId.toString() === merchantId.toString());
    if (!slice) return;

    if (slice.fulfillmentStatus === 'delivered') completedOrders += 1;
    else if (['pending', 'confirmed', 'processing', 'shipped'].includes(slice.fulfillmentStatus)) {
      pendingOrders += 1;
    }

    if (slice.fulfillmentStatus !== 'cancelled' && order.paymentStatus !== 'failed') {
      totalSales += slice.subtotal;
      totalCommission += slice.commissionAmount;
      netRevenue += slice.netMerchantAmount;

      const dt = new Date(order.createdAt);
      const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (mKey === currentMonthKey) currentMonthRevenue += slice.subtotal;
      if (mKey === prevMonthKey) prevMonthRevenue += slice.subtotal;
      if (monthlyMap.has(mKey)) {
        const entry = monthlyMap.get(mKey);
        entry.revenue += slice.subtotal;
        entry.net += slice.netMerchantAmount;
        entry.orders += 1;
      }
    }
  });

  const salesGrowth =
    prevMonthRevenue > 0
      ? Math.round(((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100)
      : currentMonthRevenue > 0
      ? 100
      : 0;

  return sendResponse(res, 200, 'Merchant dashboard fetched', {
    merchant: req.merchant,
    stats: {
      totalSales,
      totalCommission,
      netRevenue,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      totalProducts,
      lowStockCount: lowStockProducts.length,
      monthlyRevenue: currentMonthRevenue,
      salesGrowth,
    },
    lowStockProducts,
    bestSellingProducts,
    revenueChart: Array.from(monthlyMap.values()),
  });
});

export const getMerchantOrders = asyncHandler(async (req, res) => {
  const merchantId = req.merchant._id;
  const query = { 'merchantOrders.merchantId': merchantId };

  const orders = await Order.find(query)
    .populate('customerId', 'name email phone')
    .sort({ createdAt: -1 });

  // Strictly scope each order response to this merchant's slice & items
  const scopedOrders = orders
    .map((order) => {
      const merchantSlice = order.merchantOrders.find(
        (m) => m.merchantId.toString() === merchantId.toString()
      );
      const merchantItems = order.items.filter(
        (item) => item.merchantId.toString() === merchantId.toString()
      );
      if (req.query.status && merchantSlice.fulfillmentStatus !== req.query.status) {
        return null;
      }
      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        customer: order.customerId,
        shippingAddress: order.shippingAddress,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        items: merchantItems,
        merchantOrder: merchantSlice,
      };
    })
    .filter(Boolean);

  return sendResponse(res, 200, 'Merchant orders fetched', { orders: scopedOrders });
});

export const getMerchantAnalytics = asyncHandler(async (req, res) => {
  const merchantId = req.merchant._id;
  const [orders, products, reviews] = await Promise.all([
    Order.find({ 'merchantOrders.merchantId': merchantId }).sort({ createdAt: 1 }),
    Product.find({ merchantId }).populate('categoryId', 'name'),
    Review.find({ merchantId })
      .populate('customerId', 'name')
      .populate('productId', 'name slug')
      .sort({ createdAt: -1 }),
  ]);

  const dailyMap = new Map();
  const statusCounts = { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
  const payoutHistory = [];

  orders.forEach((order) => {
    const slice = order.merchantOrders.find((m) => m.merchantId.toString() === merchantId.toString());
    if (!slice) return;

    statusCounts[slice.fulfillmentStatus] = (statusCounts[slice.fulfillmentStatus] || 0) + 1;

    if (slice.fulfillmentStatus !== 'cancelled' && order.paymentStatus !== 'failed') {
      const dayKey = new Date(order.createdAt).toISOString().slice(0, 10);
      const existing = dailyMap.get(dayKey) || { date: dayKey, gross: 0, net: 0, commission: 0, orders: 0 };
      existing.gross += slice.subtotal;
      existing.commission += slice.commissionAmount;
      existing.net += slice.netMerchantAmount;
      existing.orders += 1;
      dailyMap.set(dayKey, existing);

      payoutHistory.push({
        orderId: order._id,
        orderNumber: order.orderNumber,
        date: order.createdAt,
        grossAmount: slice.subtotal,
        commissionRate: slice.commissionRate,
        commissionAmount: slice.commissionAmount,
        netAmount: slice.netMerchantAmount,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: slice.fulfillmentStatus,
      });
    }
  });

  const categoryBreakdownMap = new Map();
  products.forEach((p) => {
    const catName = p.categoryId?.name || 'Uncategorized';
    const curr = categoryBreakdownMap.get(catName) || { category: catName, products: 0, sold: 0 };
    curr.products += 1;
    curr.sold += p.soldCount || 0;
    categoryBreakdownMap.set(catName, curr);
  });

  return sendResponse(res, 200, 'Merchant analytics fetched', {
    dailySeries: Array.from(dailyMap.values()).slice(-30),
    statusDistribution: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    categoryPerformance: Array.from(categoryBreakdownMap.values()),
    payoutHistory: payoutHistory.reverse(),
    reviews,
  });
});
