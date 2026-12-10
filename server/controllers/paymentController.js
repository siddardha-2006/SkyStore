import crypto from 'crypto';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Merchant from '../models/Merchant.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runWithOptionalTransaction, finalizeOrderAfterPayment } from '../services/orderService.js';
import { createNotification } from '../utils/notificationHelper.js';
import { sendEmail } from '../config/mailer.js';

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Incomplete Razorpay payment verification payload');
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new ApiError(500, 'Razorpay secret is not configured');
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    throw new ApiError(400, 'Invalid payment signature. Verification failed.');
  }

  const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id });
  const order = await Order.findById(orderId || payment?.orderId);

  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customerId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Unauthorized payment verification');
  }

  if (order.paymentStatus === 'paid') {
    return sendResponse(res, 200, 'Payment already verified', { order });
  }

  await runWithOptionalTransaction(async (session) => {
    await finalizeOrderAfterPayment({
      order,
      userId: req.user._id,
      couponCode: order.couponCode,
      session,
    });

    order.paymentStatus = 'paid';
    order.orderStatus = 'processing';
    await order.save({ session });

    if (payment) {
      payment.gatewayPaymentId = razorpay_payment_id;
      payment.gatewaySignature = razorpay_signature;
      payment.paymentStatus = 'captured';
      await payment.save({ session });
    }
  });

  await createNotification({
    userId: req.user._id,
    title: 'Payment Successful',
    message: `Payment received for order ${order.orderNumber} (₹${order.totalAmount}).`,
    type: 'payment',
    link: '/profile?tab=orders',
  });

  // Notify merchants
  const merchantIds = order.merchantOrders.map((m) => m.merchantId);
  const merchants = await Merchant.find({ _id: { $in: merchantIds } });
  for (const m of merchants) {
    await createNotification({
      userId: m.userId,
      title: 'New Paid Order',
      message: `Order ${order.orderNumber} is paid and ready for processing.`,
      type: 'order',
      link: '/merchant/orders',
    });
  }

  await sendEmail({
    to: req.user.email,
    subject: `SKY STORE Payment Confirmed — ${order.orderNumber}`,
    html: `<h2>Payment Confirmed</h2><p>Your order <strong>${order.orderNumber}</strong> (₹${order.totalAmount}) is now being processed.</p>`,
  }).catch(() => {});

  return sendResponse(res, 200, 'Payment verified and order confirmed', { order });
});

export const handleRazorpayFailure = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, reason = 'Payment cancelled or failed' } = req.body;

  const payment = razorpay_order_id
    ? await Payment.findOne({ gatewayOrderId: razorpay_order_id })
    : await Payment.findOne({ orderId });

  const order = await Order.findById(orderId || payment?.orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customerId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'failed';
    order.orderStatus = 'cancelled';
    order.cancellationReason = reason;
    await order.save();
  }

  if (payment && payment.paymentStatus !== 'captured') {
    payment.paymentStatus = 'failed';
    payment.failureReason = reason;
    await payment.save();
  }

  return sendResponse(res, 200, 'Payment failure recorded without affecting inventory', { order });
});
