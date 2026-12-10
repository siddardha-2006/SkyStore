import crypto from 'crypto';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Merchant from '../models/Merchant.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeCouponDiscount } from './cartController.js';
import {
  runWithOptionalTransaction,
  finalizeOrderAfterPayment,
  restoreOrderStock,
  deriveParentOrderStatus,
} from '../services/orderService.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { createNotification } from '../utils/notificationHelper.js';
import { sendEmail } from '../config/mailer.js';

const generateOrderNumber = () => {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SKY-${year}-${code}`;
};

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = 'razorpay', couponCode, directItem } = req.body;

  // Determine source items (either direct Buy Now item or persistent Cart)
  let rawItems = [];
  let appliedCouponDoc = null;

  if (directItem && directItem.productId) {
    rawItems = [
      {
        productId: directItem.productId,
        quantity: Math.max(1, Number(directItem.quantity) || 1),
        selectedVariants: directItem.selectedVariants || {},
      },
    ];
  } else {
    const cart = await Cart.findOne({ userId: req.user._id }).populate('appliedCoupon');
    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Your shopping cart is empty');
    }
    rawItems = cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      selectedVariants: Object.fromEntries(item.selectedVariants || []),
    }));
    appliedCouponDoc = cart.appliedCoupon;
  }

  if (couponCode) {
    appliedCouponDoc = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
  }

  const settings = (await PlatformSetting.findOne({ key: 'global' })) || {
    defaultCommissionRate: 10,
    shippingFee: 99,
    freeShippingThreshold: 999,
  };

  // Fetch authoritative products & merchants from DB
  const productIds = rawItems.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds } }).populate('merchantId');
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let subtotal = 0;
  const orderItems = [];
  const merchantGroupMap = new Map();

  for (const raw of rawItems) {
    const product = productMap.get(raw.productId.toString());
    if (!product || product.status !== 'approved') {
      throw new ApiError(400, 'One or more products in your order are no longer available');
    }
    if (!product.merchantId || product.merchantId.approvalStatus !== 'approved') {
      throw new ApiError(400, `Store for ${product.name} is currently unavailable`);
    }
    if (product.stock < raw.quantity) {
      throw new ApiError(400, `Insufficient stock for ${product.name}. Available: ${product.stock}`);
    }

    const effectivePrice =
      product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;

    const lineTotal = effectivePrice * raw.quantity;
    subtotal += lineTotal;

    orderItems.push({
      productId: product._id,
      merchantId: product.merchantId._id,
      name: product.name,
      image: product.images?.[0]?.url || '',
      quantity: raw.quantity,
      price: product.price,
      discountPrice: product.discountPrice,
      effectivePrice,
      selectedVariants: raw.selectedVariants || {},
      fulfillmentStatus: 'pending',
    });

    const mId = product.merchantId._id.toString();
    if (!merchantGroupMap.has(mId)) {
      const rate =
        product.merchantId.commissionRate !== null && product.merchantId.commissionRate !== undefined
          ? product.merchantId.commissionRate
          : settings.defaultCommissionRate;

      merchantGroupMap.set(mId, {
        merchantId: product.merchantId._id,
        merchantUserId: product.merchantId.userId,
        storeName: product.merchantId.storeName,
        subtotal: 0,
        commissionRate: rate,
      });
    }
    merchantGroupMap.get(mId).subtotal += lineTotal;
  }

  // Validate coupon server-side
  let discount = 0;
  let validatedCouponCode = '';
  if (appliedCouponDoc) {
    const isExpired = new Date(appliedCouponDoc.expiryDate) < new Date();
    const alreadyUsed = appliedCouponDoc.usedBy?.some(
      (u) => u.userId.toString() === req.user._id.toString()
    );
    if (
      !appliedCouponDoc.isActive ||
      isExpired ||
      appliedCouponDoc.usedCount >= appliedCouponDoc.usageLimit ||
      alreadyUsed ||
      subtotal < appliedCouponDoc.minimumOrderValue
    ) {
      throw new ApiError(400, 'Applied coupon is invalid or ineligible for this order');
    }
    discount = computeCouponDiscount(appliedCouponDoc, subtotal);
    validatedCouponCode = appliedCouponDoc.code;
  }

  const shippingCharge = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const totalAmount = Math.max(0, Math.round((subtotal + shippingCharge - discount) * 100) / 100);

  const merchantOrders = Array.from(merchantGroupMap.values()).map((g) => {
    const commissionAmount = Math.round(((g.subtotal * g.commissionRate) / 100) * 100) / 100;
    const netMerchantAmount = Math.round((g.subtotal - commissionAmount) * 100) / 100;
    return {
      merchantId: g.merchantId,
      storeName: g.storeName,
      subtotal: g.subtotal,
      commissionRate: g.commissionRate,
      commissionAmount,
      netMerchantAmount,
      fulfillmentStatus: 'pending',
      statusHistory: [{ status: 'pending', note: 'Order created', updatedBy: req.user._id }],
    };
  });

  if (paymentMethod === 'razorpay') {
    const razorpay = getRazorpayInstance();
    if (!razorpay || !isRazorpayConfigured()) {
      throw new ApiError(
        503,
        'Razorpay gateway keys are not configured in server/.env. Please configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or select Cash on Delivery.'
      );
    }

    const orderNumber = generateOrderNumber();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100), // paise
      currency: 'INR',
      receipt: orderNumber,
    });

    const order = await Order.create({
      orderNumber,
      customerId: req.user._id,
      items: orderItems,
      merchantOrders,
      shippingAddress,
      subtotal,
      shippingCharge,
      discount,
      couponCode: validatedCouponCode,
      totalAmount,
      paymentStatus: 'pending',
      paymentMethod: 'razorpay',
      orderStatus: 'pending',
      stockDeducted: false,
    });

    await Payment.create({
      orderId: order._id,
      customerId: req.user._id,
      amount: totalAmount,
      currency: 'INR',
      paymentGateway: 'razorpay',
      gatewayOrderId: rzpOrder.id,
      paymentStatus: 'created',
    });

    return sendResponse(res, 201, 'Razorpay order initiated', {
      order,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  }

  // Cash on Delivery flow with atomic stock deduction
  const order = await runWithOptionalTransaction(async (session) => {
    const [createdOrder] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          customerId: req.user._id,
          items: orderItems,
          merchantOrders,
          shippingAddress,
          subtotal,
          shippingCharge,
          discount,
          couponCode: validatedCouponCode,
          totalAmount,
          paymentStatus: 'pending',
          paymentMethod: 'cod',
          orderStatus: 'processing',
          stockDeducted: false,
        },
      ],
      { session }
    );

    await finalizeOrderAfterPayment({
      order: createdOrder,
      userId: req.user._id,
      couponCode: validatedCouponCode,
      session,
    });
    await createdOrder.save({ session });

    await Payment.create(
      [
        {
          orderId: createdOrder._id,
          customerId: req.user._id,
          amount: totalAmount,
          currency: 'INR',
          paymentGateway: 'cod',
          paymentStatus: 'created',
        },
      ],
      { session }
    );

    return createdOrder;
  });

  // Notify customer & participating merchants
  await createNotification({
    userId: req.user._id,
    title: 'Order Confirmed',
    message: `Your order ${order.orderNumber} for ₹${order.totalAmount} has been placed.`,
    type: 'order',
    link: '/profile?tab=orders',
  });

  for (const g of merchantGroupMap.values()) {
    await createNotification({
      userId: g.merchantUserId,
      title: 'New Incoming Order',
      message: `Order ${order.orderNumber} contains items worth ₹${g.subtotal} for ${g.storeName}.`,
      type: 'order',
      link: '/merchant/orders',
    });
  }

  await sendEmail({
    to: req.user.email,
    subject: `SKY STORE Order Confirmed — ${order.orderNumber}`,
    html: `<h2>Thank you for shopping with SKY STORE!</h2><p>Order <strong>${order.orderNumber}</strong> total: ₹${order.totalAmount}</p>`,
  }).catch(() => {});

  return sendResponse(res, 201, 'Order placed successfully', { order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customerId: req.user._id })
    .populate('merchantOrders.merchantId', 'storeName storeSlug logo')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Customer orders fetched', { orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customerId', 'name email phone')
    .populate('merchantOrders.merchantId', 'storeName storeSlug logo');

  if (!order) throw new ApiError(404, 'Order not found');

  if (req.user.role === 'customer' && order.customerId._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only view your own orders');
  }

  if (req.user.role === 'merchant') {
    const merchant = await Merchant.findOne({ userId: req.user._id });
    const slice = merchant
      ? order.merchantOrders.find((m) => m.merchantId._id.toString() === merchant._id.toString())
      : null;
    if (!slice) throw new ApiError(403, 'This order does not belong to your store');

    return sendResponse(res, 200, 'Merchant order fetched', {
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        shippingAddress: order.shippingAddress,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        items: order.items.filter((i) => i.merchantId.toString() === merchant._id.toString()),
        merchantOrders: [slice],
      },
    });
  }

  return sendResponse(res, 200, 'Order fetched', { order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by user' } = req.body || {};
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const isOwner = order.customerId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to cancel this order');
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Order is already cancelled');
  }

  const hasShippedOrDelivered = order.merchantOrders.some((m) =>
    ['shipped', 'delivered'].includes(m.fulfillmentStatus)
  );
  if (hasShippedOrDelivered && !isAdmin) {
    throw new ApiError(400, 'Cannot cancel order after items have been shipped or delivered');
  }

  await runWithOptionalTransaction(async (session) => {
    if (order.stockDeducted) {
      await restoreOrderStock(order.items, session);
      order.stockDeducted = false;
    }

    order.orderStatus = 'cancelled';
    order.cancellationReason = reason;
    order.items.forEach((item) => {
      item.fulfillmentStatus = 'cancelled';
    });
    order.merchantOrders.forEach((group) => {
      group.fulfillmentStatus = 'cancelled';
      group.statusHistory.push({ status: 'cancelled', note: reason, updatedBy: req.user._id });
    });

    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
      await Payment.findOneAndUpdate(
        { orderId: order._id },
        { paymentStatus: 'refunded' },
        { session }
      );
    }

    await order.save({ session });
  });

  await createNotification({
    userId: order.customerId,
    title: 'Order Cancelled',
    message: `Order ${order.orderNumber} has been cancelled.${order.paymentStatus === 'refunded' ? ' Refund initiated.' : ''}`,
    type: 'order',
    link: '/profile?tab=orders',
  });

  return sendResponse(res, 200, 'Order cancelled successfully', { order });
});

export const updateMerchantOrderStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, carrier, note } = req.body;
  const validStatuses = ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    throw new ApiError(400, 'Invalid fulfillment status');
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  let targetMerchantId = req.body.merchantId;
  if (req.user.role === 'merchant') {
    targetMerchantId = req.merchant._id.toString();
  }

  const group = order.merchantOrders.find(
    (m) => m.merchantId.toString() === targetMerchantId?.toString()
  );
  if (!group) {
    throw new ApiError(403, 'Merchant order group not found in this order');
  }

  if (group.fulfillmentStatus === 'cancelled') {
    throw new ApiError(400, 'Cancelled order group cannot be updated');
  }

  await runWithOptionalTransaction(async (session) => {
    group.fulfillmentStatus = status;
    if (trackingNumber !== undefined) group.trackingNumber = trackingNumber;
    if (carrier !== undefined) group.carrier = carrier;
    group.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.user._id,
    });

    const groupItems = [];
    order.items.forEach((item) => {
      if (item.merchantId.toString() === group.merchantId.toString()) {
        item.fulfillmentStatus = status;
        groupItems.push(item);
      }
    });

    if (status === 'cancelled' && order.stockDeducted) {
      await restoreOrderStock(groupItems, session);
    }

    order.orderStatus = deriveParentOrderStatus(order.merchantOrders);
    if (order.orderStatus === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      await Payment.findOneAndUpdate(
        { orderId: order._id },
        { paymentStatus: 'captured' },
        { session }
      );
    }

    await order.save({ session });
  });

  await createNotification({
    userId: order.customerId,
    title: `Order ${status.toUpperCase()}`,
    message: `${group.storeName} updated your items in ${order.orderNumber} to "${status}".`,
    type: 'order',
    link: '/profile?tab=orders',
  });

  return sendResponse(res, 200, 'Fulfillment status updated', { order });
});
