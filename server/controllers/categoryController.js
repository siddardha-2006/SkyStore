import Category from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { uploadImageBuffer, deleteImage } from '../config/cloudinary.js';
import { recordAuditLog } from '../utils/auditLogger.js';

export const getCategories = asyncHandler(async (req, res) => {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const categories = await Category.find(filter)
    .populate('parentCategoryId', 'name slug')
    .sort({ name: 1 });

  return sendResponse(res, 200, 'Categories fetched', { categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, parentCategoryId, isActive } = req.body;
  if (!name || !name.trim()) {
    throw new ApiError(400, 'Category name is required');
  }

  const slug = slugify(name);
  const existing = await Category.findOne({ slug });
  if (existing) {
    throw new ApiError(409, 'Category with this name already exists');
  }

  let image = { url: '', publicId: '' };
  if (req.file) {
    image = await uploadImageBuffer(req.file.buffer, 'sky-store/categories', req.file.mimetype);
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    description: description || '',
    parentCategoryId: parentCategoryId || null,
    isActive: isActive !== undefined ? isActive !== 'false' && isActive !== false : true,
    image,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name: category.name },
    req,
  });

  return sendResponse(res, 201, 'Category created', { category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  const { name, description, parentCategoryId, isActive } = req.body;
  if (name && name.trim() !== category.name) {
    category.name = name.trim();
    category.slug = slugify(name);
  }
  if (description !== undefined) category.description = description;
  if (parentCategoryId !== undefined) category.parentCategoryId = parentCategoryId || null;
  if (isActive !== undefined) category.isActive = isActive !== 'false' && isActive !== false;

  if (req.file) {
    if (category.image?.publicId) await deleteImage(category.image.publicId);
    category.image = await uploadImageBuffer(req.file.buffer, 'sky-store/categories', req.file.mimetype);
  }

  await category.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'CATEGORY_UPDATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name: category.name, isActive: category.isActive },
    req,
  });

  return sendResponse(res, 200, 'Category updated', { category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  if (category.image?.publicId) await deleteImage(category.image.publicId);
  await category.deleteOne();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'CATEGORY_DELETED',
    targetType: 'Category',
    targetId: category._id,
    details: { name: category.name },
    req,
  });

  return sendResponse(res, 200, 'Category deleted');
});
