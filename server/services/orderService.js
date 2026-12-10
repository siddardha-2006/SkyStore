import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Merchant from '../models/Merchant.js';
import Coupon from '../models/Coupon.js';
import Cart from '../models/Cart.js';
import { canUseTransactions } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

export const runWithOptionalTransaction = async (work) => {
  if (canUseTransactions()) {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const result = await work(session);
      await session.commitTransaction();
      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }
  return work(null);
};

export const deductOrderStock = async (items, session = null) => {
  const deducted = [];
  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity }, status: 'approved' },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true, session }
      );
      if (!updated) {
        throw new ApiError(400, `Insufficient stock for ${item.name}`);
      }
      deducted.push({ productId: item.productId, quantity: item.quantity });
    }
  } catch (err) {
    // Compensating rollback when running without multi-document transactions
    if (!session && deducted.length > 0) {
      for (const d of deducted) {
        await Product.findByIdAndUpdate(d.productId, {
          $inc: { stock: d.quantity, soldCount: -d.quantity },
        });
      }
    }
    throw err;
  }
};

export const restoreOrderStock = async (items, session = null) => {
  for (const item of items) {
    await Product.findByIdAndUpdate(
      item.productId,
      { $inc: { stock: item.quantity, soldCount: -item.quantity } },
      { session }
    );
  }
};

export const finalizeOrderAfterPayment = async ({ order, userId, couponCode, session = null }) => {
  if (!order.stockDeducted) {
    await deductOrderStock(order.items, session);
    order.stockDeducted = true;
  }

  // Increment merchant totalSales
  for (const group of order.merchantOrders) {
    await Merchant.findByIdAndUpdate(
      group.merchantId,
      { $inc: { totalSales: group.subtotal } },
      { session }
    );
  }

  // Mark coupon usage
  if (couponCode) {
    await Coupon.findOneAndUpdate(
      { code: couponCode.toUpperCase() },
      {
        $inc: { usedCount: 1 },
        $push: { usedBy: { userId, usedAt: new Date() } },
      },
      { session }
    );
  }

  // Clear customer cart
  await Cart.findOneAndUpdate(
    { userId },
    { $set: { items: [], appliedCoupon: null } },
    { session }
  );
};

export const deriveParentOrderStatus = (merchantOrders) => {
  const statuses = merchantOrders.map((m) => m.fulfillmentStatus);
  if (statuses.every((s) => s === 'cancelled')) return 'cancelled';
  const active = statuses.filter((s) => s !== 'cancelled');
  if (active.length === 0) return 'cancelled';
  if (active.every((s) => s === 'delivered')) return 'delivered';
  if (active.every((s) => s === 'shipped' || s === 'delivered')) {
    return active.some((s) => s === 'shipped') ? 'shipped' : 'delivered';
  }
  if (active.some((s) => s === 'shipped' || s === 'delivered')) return 'partially_shipped';
  if (active.some((s) => s === 'confirmed' || s === 'processing')) return 'processing';
  return 'pending';
};
