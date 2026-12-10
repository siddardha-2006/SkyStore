import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const computeCouponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (subtotal * coupon.discountValue) / 100;
    if (coupon.maximumDiscount !== null && coupon.maximumDiscount > 0) {
      discount = Math.min(discount, coupon.maximumDiscount);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(Math.round(discount * 100) / 100, subtotal);
};

export const buildPopulatedCartSummary = async (userId) => {
  let cart = await Cart.findOne({ userId })
    .populate({
      path: 'items.productId',
      select: 'name slug images price discountPrice stock status merchantId variants',
      populate: { path: 'merchantId', select: 'storeName storeSlug approvalStatus' },
    })
    .populate('appliedCoupon');

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  // Filter out removed or unapproved products cleanly
  const validItems = cart.items.filter(
    (item) =>
      item.productId &&
      item.productId.status === 'approved' &&
      item.productId.merchantId?.approvalStatus === 'approved'
  );

  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  let subtotal = 0;
  const formattedItems = validItems.map((item) => {
    const p = item.productId;
    const effectivePrice = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
    const lineTotal = effectivePrice * item.quantity;
    subtotal += lineTotal;
    return {
      _id: item._id,
      productId: p._id,
      name: p.name,
      slug: p.slug,
      image: p.images?.[0]?.url || '',
      price: p.price,
      discountPrice: p.discountPrice,
      effectivePrice,
      stock: p.stock,
      quantity: item.quantity,
      lineTotal,
      selectedVariants: Object.fromEntries(item.selectedVariants || []),
      merchant: {
        _id: p.merchantId._id,
        storeName: p.merchantId.storeName,
        storeSlug: p.merchantId.storeSlug,
      },
    };
  });

  const settings = (await PlatformSetting.findOne({ key: 'global' })) || {
    shippingFee: 99,
    freeShippingThreshold: 999,
  };

  const shippingCharge =
    subtotal === 0 || subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;

  let discount = 0;
  let couponData = null;

  if (cart.appliedCoupon) {
    const c = cart.appliedCoupon;
    const isExpired = new Date(c.expiryDate) < new Date();
    const alreadyUsedByUser = c.usedBy?.some((u) => u.userId.toString() === userId.toString());
    if (
      c.isActive &&
      !isExpired &&
      c.usedCount < c.usageLimit &&
      !alreadyUsedByUser &&
      subtotal >= c.minimumOrderValue
    ) {
      discount = computeCouponDiscount(c, subtotal);
      couponData = { code: c.code, discountType: c.discountType, discountValue: c.discountValue };
    } else {
      cart.appliedCoupon = null;
      await cart.save();
    }
  }

  const totalAmount = Math.max(0, subtotal + shippingCharge - discount);

  return {
    items: formattedItems,
    subtotal,
    shippingCharge,
    freeShippingThreshold: settings.freeShippingThreshold,
    discount,
    coupon: couponData,
    totalAmount,
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const summary = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, 'Cart fetched', summary);
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, selectedVariants = {} } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);

  const product = await Product.findById(productId).populate('merchantId', 'approvalStatus');
  if (!product || product.status !== 'approved' || product.merchantId?.approvalStatus !== 'approved') {
    throw new ApiError(404, 'Product is not available');
  }
  if (product.stock < qty) {
    throw new ApiError(400, `Only ${product.stock} unit(s) available in stock`);
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = await Cart.create({ userId: req.user._id, items: [] });
  }

  const variantKey = JSON.stringify(selectedVariants || {});
  const existingItem = cart.items.find(
    (item) =>
      item.productId.toString() === productId &&
      JSON.stringify(Object.fromEntries(item.selectedVariants || [])) === variantKey
  );

  if (existingItem) {
    const newQty = existingItem.quantity + qty;
    if (newQty > product.stock) {
      throw new ApiError(400, `Cannot exceed available stock (${product.stock})`);
    }
    existingItem.quantity = newQty;
  } else {
    cart.items.push({
      productId: product._id,
      merchantId: product.merchantId._id,
      quantity: qty,
      selectedVariants,
    });
  }

  await cart.save();
  const summary = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, 'Added to cart', summary);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId, itemId, quantity } = req.body;
  const qty = Number(quantity);

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  const item = itemId
    ? cart.items.id(itemId)
    : cart.items.find((i) => i.productId.toString() === productId);

  if (!item) throw new ApiError(404, 'Item not found in cart');

  if (qty <= 0) {
    item.deleteOne();
  } else {
    const product = await Product.findById(item.productId);
    if (!product || product.stock < qty) {
      throw new ApiError(400, `Only ${product?.stock || 0} unit(s) available`);
    }
    item.quantity = qty;
  }

  await cart.save();
  const summary = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, 'Cart updated', summary);
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  const id = req.params.productId;
  cart.items = cart.items.filter(
    (item) => item.productId.toString() !== id && item._id.toString() !== id
  );

  await cart.save();
  const summary = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, 'Item removed from cart', summary);
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const code = (req.body.code || '').trim().toUpperCase();
  if (!code) throw new ApiError(400, 'Coupon code is required');

  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) throw new ApiError(404, 'Invalid or inactive coupon code');
  if (new Date(coupon.expiryDate) < new Date()) throw new ApiError(400, 'Coupon has expired');
  if (coupon.usedCount >= coupon.usageLimit) throw new ApiError(400, 'Coupon usage limit reached');
  if (coupon.usedBy?.some((u) => u.userId.toString() === req.user._id.toString())) {
    throw new ApiError(400, 'You have already redeemed this coupon');
  }

  const cartSummary = await buildPopulatedCartSummary(req.user._id);
  if (cartSummary.subtotal < coupon.minimumOrderValue) {
    throw new ApiError(
      400,
      `Minimum order value of ₹${coupon.minimumOrderValue} required for this coupon`
    );
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  cart.appliedCoupon = coupon._id;
  await cart.save();

  const updated = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, `Coupon ${coupon.code} applied`, updated);
});

export const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (cart) {
    cart.appliedCoupon = null;
    await cart.save();
  }
  const updated = await buildPopulatedCartSummary(req.user._id);
  return sendResponse(res, 200, 'Coupon removed', updated);
});
