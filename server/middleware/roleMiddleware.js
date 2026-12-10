import Merchant from '../models/Merchant.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action');
    }
    next();
  };
};

export const attachMerchant = asyncHandler(async (req, res, next) => {
  if (!req.user || req.user.role !== 'merchant') {
    throw new ApiError(403, 'Merchant account required');
  }
  const merchant = await Merchant.findOne({ userId: req.user._id });
  if (!merchant) {
    throw new ApiError(404, 'Merchant store profile not found');
  }
  req.merchant = merchant;
  next();
});

export const requireApprovedMerchant = asyncHandler(async (req, res, next) => {
  if (!req.merchant) {
    const merchant = await Merchant.findOne({ userId: req.user._id });
    if (!merchant) throw new ApiError(404, 'Merchant store profile not found');
    req.merchant = merchant;
  }

  if (req.merchant.approvalStatus !== 'approved') {
    throw new ApiError(
      403,
      `Store is currently ${req.merchant.approvalStatus}. Only approved merchants can perform this action.`
    );
  }
  next();
});
