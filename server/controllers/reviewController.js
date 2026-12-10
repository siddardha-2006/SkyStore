import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Merchant from '../models/Merchant.js';
import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadImageBuffer } from '../config/cloudinary.js';

const recalculateRatings = async (productId, merchantId) => {
  const [productStats] = await Review.aggregate([
    { $match: { productId } },
    { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await Product.findByIdAndUpdate(productId, {
    averageRating: productStats ? Math.round(productStats.avg * 10) / 10 : 0,
    totalReviews: productStats ? productStats.count : 0,
  });

  const [merchantStats] = await Review.aggregate([
    { $match: { merchantId } },
    { $group: { _id: '$merchantId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await Merchant.findByIdAndUpdate(merchantId, {
    rating: merchantStats ? Math.round(merchantStats.avg * 10) / 10 : 0,
    totalReviews: merchantStats ? merchantStats.count : 0,
  });
};

export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  // Strictly enforce verified purchase
  const purchasedOrder = await Order.findOne({
    customerId: req.user._id,
    orderStatus: { $ne: 'cancelled' },
    $or: [{ paymentStatus: 'paid' }, { orderStatus: 'delivered' }],
    items: {
      $elemMatch: {
        productId: product._id,
        fulfillmentStatus: { $ne: 'cancelled' },
      },
    },
  });

  if (!purchasedOrder) {
    throw new ApiError(403, 'Only verified purchasers of this product can submit a review');
  }

  const existing = await Review.findOne({ productId: product._id, customerId: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product');
  }

  const images = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      images.push(await uploadImageBuffer(file.buffer, 'sky-store/reviews', file.mimetype));
    }
  }

  const review = await Review.create({
    productId: product._id,
    merchantId: product.merchantId,
    customerId: req.user._id,
    orderId: purchasedOrder._id,
    rating: Number(rating),
    comment,
    images,
  });

  await recalculateRatings(product._id, product.merchantId);

  const populated = await Review.findById(review._id).populate('customerId', 'name profileImage');
  return sendResponse(res, 201, 'Review submitted successfully', { review: populated });
});

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('customerId', 'name profileImage')
    .sort({ createdAt: -1 });

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    distribution[r.rating] = (distribution[r.rating] || 0) + 1;
  });

  return sendResponse(res, 200, 'Reviews fetched', { reviews, distribution });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ customerId: req.user._id })
    .populate('productId', 'name slug images')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, 'User reviews fetched', { reviews });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');

  if (req.body.merchantReply !== undefined && req.user.role === 'merchant') {
    const merchant = await Merchant.findOne({ userId: req.user._id });
    if (!merchant || review.merchantId.toString() !== merchant._id.toString()) {
      throw new ApiError(403, 'You can only reply to reviews on your own products');
    }
    review.merchantReply = {
      comment: req.body.merchantReply,
      repliedAt: new Date(),
    };
    await review.save();
    return sendResponse(res, 200, 'Reply saved', { review });
  }

  if (review.customerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this review');
  }

  if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
  if (req.body.comment !== undefined) review.comment = req.body.comment;
  await review.save();

  await recalculateRatings(review.productId, review.merchantId);
  return sendResponse(res, 200, 'Review updated', { review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');

  if (review.customerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this review');
  }

  const { productId, merchantId } = review;
  await review.deleteOne();
  await recalculateRatings(productId, merchantId);

  return sendResponse(res, 200, 'Review deleted');
});
