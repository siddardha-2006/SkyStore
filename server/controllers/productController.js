import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Merchant from '../models/Merchant.js';
import Category from '../models/Category.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uniqueSlug } from '../utils/slugify.js';
import { uploadImageBuffer, deleteImage } from '../config/cloudinary.js';

const parseJsonField = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 12,
    category,
    minPrice,
    maxPrice,
    rating,
    brand,
    merchantId,
    search,
    featured,
    onSale,
    sort = 'newest',
  } = req.query;

  const approvedMerchants = await Merchant.find({ approvalStatus: 'approved' }).select('_id');
  const approvedMerchantIds = approvedMerchants.map((m) => m._id);

  const filter = {
    status: 'approved',
    merchantId: { $in: approvedMerchantIds },
  };

  if (merchantId && mongoose.Types.ObjectId.isValid(merchantId)) {
    const isApproved = approvedMerchantIds.some((id) => id.toString() === merchantId);
    filter.merchantId = isApproved ? new mongoose.Types.ObjectId(merchantId) : null;
  }

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.categoryId = new mongoose.Types.ObjectId(category);
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() });
      if (catDoc) filter.categoryId = catDoc._id;
    }
  }

  if (brand) {
    filter.brand = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }

  if (rating) {
    filter.averageRating = { $gte: Number(rating) };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (onSale === 'true') {
    filter.discountPrice = { $ne: null, $gt: 0 };
  }

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { brand: regex }];
  }

  let sortObj = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortObj = { price: 1 };
      break;
    case 'price_desc':
      sortObj = { price: -1 };
      break;
    case 'rating':
      sortObj = { averageRating: -1, totalReviews: -1 };
      break;
    case 'popular':
    case 'best_selling':
      sortObj = { soldCount: -1, averageRating: -1 };
      break;
    default:
      sortObj = { createdAt: -1 };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, brands] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .populate('merchantId', 'storeName storeSlug rating logo')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
    Product.distinct('brand', { status: 'approved', merchantId: { $in: approvedMerchantIds } }),
  ]);

  return sendResponse(
    res,
    200,
    'Products fetched',
    { products, brands: brands.filter(Boolean).sort() },
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    }
  );
});

export const searchProducts = asyncHandler(async (req, res) => {
  const q = (req.query.q || req.query.search || '').trim();
  if (!q) {
    return sendResponse(res, 200, 'Empty query', { suggestions: [], products: [] });
  }

  const approvedMerchants = await Merchant.find({ approvalStatus: 'approved' }).select('_id');
  const approvedIds = approvedMerchants.map((m) => m._id);

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const products = await Product.find({
    status: 'approved',
    merchantId: { $in: approvedIds },
    $or: [{ name: regex }, { brand: regex }, { description: regex }],
  })
    .populate('categoryId', 'name slug')
    .populate('merchantId', 'storeName storeSlug')
    .sort({ soldCount: -1, averageRating: -1 })
    .limit(8);

  return sendResponse(res, 200, 'Search results', {
    suggestions: products.map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      price: p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price,
      image: p.images?.[0]?.url || '',
      category: p.categoryId?.name || '',
      storeName: p.merchantId?.storeName || '',
    })),
    products,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };

  const product = await Product.findOne(query)
    .populate('categoryId', 'name slug')
    .populate('merchantId', 'storeName storeSlug description logo rating totalReviews approvalStatus');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (product.status !== 'approved' || product.merchantId?.approvalStatus !== 'approved') {
    const isAdmin = req.user?.role === 'admin';
    let isOwnerMerchant = false;
    if (req.user?.role === 'merchant') {
      const m = await Merchant.findOne({ userId: req.user._id });
      isOwnerMerchant = m && m._id.toString() === product.merchantId._id.toString();
    }
    if (!isAdmin && !isOwnerMerchant) {
      throw new ApiError(404, 'Product not available');
    }
  }

  const approvedMerchants = await Merchant.find({ approvalStatus: 'approved' }).select('_id');
  const relatedProducts = await Product.find({
    _id: { $ne: product._id },
    categoryId: product.categoryId?._id,
    status: 'approved',
    merchantId: { $in: approvedMerchants.map((m) => m._id) },
  })
    .populate('merchantId', 'storeName storeSlug')
    .sort({ soldCount: -1 })
    .limit(4);

  return sendResponse(res, 200, 'Product fetched', { product, relatedProducts });
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    categoryId,
    brand,
    price,
    discountPrice,
    stock,
    lowStockThreshold,
    specifications,
    variants,
    isFeatured,
  } = req.body;

  const category = await Category.findById(categoryId);
  if (!category) throw new ApiError(404, 'Selected category does not exist');

  if (discountPrice && Number(discountPrice) >= Number(price)) {
    throw new ApiError(400, 'Discount price must be less than regular price');
  }

  const uploadedImages = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageBuffer(file.buffer, 'sky-store/products', file.mimetype);
      uploadedImages.push(uploaded);
    }
  } else if (req.body.imageUrls) {
    const urls = parseJsonField(req.body.imageUrls, []);
    urls.forEach((url) => {
      if (typeof url === 'string' && url.trim()) {
        uploadedImages.push({ url: url.trim(), publicId: '' });
      }
    });
  }

  if (uploadedImages.length === 0) {
    throw new ApiError(400, 'At least one product image is required');
  }

  const settings = await PlatformSetting.findOne({ key: 'global' });
  const initialStatus = settings?.requireProductApproval ? 'pending' : 'approved';

  const product = await Product.create({
    merchantId: req.merchant._id,
    name,
    slug: uniqueSlug(name),
    description,
    categoryId,
    brand: brand || req.merchant.storeName,
    images: uploadedImages,
    price: Number(price),
    discountPrice: discountPrice ? Number(discountPrice) : null,
    stock: Number(stock),
    lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
    specifications: parseJsonField(specifications, []),
    variants: parseJsonField(variants, []),
    isFeatured: Boolean(isFeatured === true || isFeatured === 'true'),
    status: initialStatus,
  });

  return sendResponse(res, 201, 'Product created successfully', { product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (req.user.role !== 'admin') {
    if (!req.merchant || product.merchantId.toString() !== req.merchant._id.toString()) {
      throw new ApiError(403, 'You can only edit your own products');
    }
  }

  const {
    name,
    description,
    categoryId,
    brand,
    price,
    discountPrice,
    stock,
    lowStockThreshold,
    specifications,
    variants,
    status,
    isFeatured,
    existingImages,
  } = req.body;

  if (name) {
    product.name = name;
  }
  if (description !== undefined) product.description = description;
  if (categoryId) product.categoryId = categoryId;
  if (brand !== undefined) product.brand = brand;
  if (price !== undefined) product.price = Number(price);
  if (discountPrice !== undefined) {
    product.discountPrice = discountPrice === '' || discountPrice === null ? null : Number(discountPrice);
  }
  if (product.discountPrice !== null && product.discountPrice >= product.price) {
    throw new ApiError(400, 'Discount price must be less than regular price');
  }
  if (stock !== undefined) product.stock = Math.max(0, Number(stock));
  if (lowStockThreshold !== undefined) product.lowStockThreshold = Math.max(0, Number(lowStockThreshold));
  if (specifications !== undefined) product.specifications = parseJsonField(specifications, product.specifications);
  if (variants !== undefined) product.variants = parseJsonField(variants, product.variants);
  if (isFeatured !== undefined) product.isFeatured = isFeatured === true || isFeatured === 'true';

  if (status && ['approved', 'archived'].includes(status)) {
    product.status = status;
  } else if (status && req.user.role === 'admin') {
    product.status = status;
  }

  let keptImages = existingImages !== undefined ? parseJsonField(existingImages, []) : product.images;
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageBuffer(file.buffer, 'sky-store/products', file.mimetype);
      keptImages.push(uploaded);
    }
  }
  if (keptImages.length > 0) {
    product.images = keptImages;
  }

  await product.save();
  return sendResponse(res, 200, 'Product updated', { product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (req.user.role !== 'admin') {
    if (!req.merchant || product.merchantId.toString() !== req.merchant._id.toString()) {
      throw new ApiError(403, 'You can only delete your own products');
    }
  }

  if (req.query.permanent === 'true') {
    for (const img of product.images || []) {
      if (img.publicId) await deleteImage(img.publicId);
    }
    await product.deleteOne();
    return sendResponse(res, 200, 'Product permanently deleted');
  }

  product.status = 'archived';
  await product.save();
  return sendResponse(res, 200, 'Product archived successfully', { product });
});

export const getMerchantOwnProducts = asyncHandler(async (req, res) => {
  const filter = { merchantId: req.merchant._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  }

  const products = await Product.find(filter)
    .populate('categoryId', 'name slug')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Merchant products fetched', { products });
});
