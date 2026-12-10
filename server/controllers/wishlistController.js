import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const populateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'products',
    select: 'name slug images price discountPrice stock averageRating totalReviews status merchantId',
    populate: { path: 'merchantId', select: 'storeName storeSlug approvalStatus' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, products: [] });
  }

  return wishlist.products.filter(
    (p) => p && p.status === 'approved' && p.merchantId?.approvalStatus === 'approved'
  );
};

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await populateWishlist(req.user._id);
  return sendResponse(res, 200, 'Wishlist fetched', { products });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId: req.user._id, products: [productId] });
  } else if (!wishlist.products.some((id) => id.toString() === productId)) {
    wishlist.products.push(productId);
    await wishlist.save();
  }

  const products = await populateWishlist(req.user._id);
  return sendResponse(res, 200, 'Added to wishlist', { products });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (wishlist) {
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== req.params.productId
    );
    await wishlist.save();
  }
  const products = await populateWishlist(req.user._id);
  return sendResponse(res, 200, 'Removed from wishlist', { products });
});
