import User from '../models/User.js';
import Merchant from '../models/Merchant.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions,
} from '../utils/tokenUtils.js';
import { uploadImageBuffer, deleteImage } from '../config/cloudinary.js';

const issueAuthSession = async (res, user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const hashedRefresh = hashToken(refreshToken);

  const existing = await User.findById(user._id).select('+refreshTokens');
  existing.refreshTokens = [...(existing.refreshTokens || []).slice(-4), hashedRefresh];
  await existing.save();

  res.cookie('refreshToken', refreshToken, refreshCookieOptions());

  let merchant = null;
  if (user.role === 'merchant') {
    merchant = await Merchant.findOne({ userId: user._id });
  }

  return {
    accessToken,
    refreshToken,
    user: user.toSafeJSON(),
    merchant,
  };
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    password,
    role: 'customer',
  });

  const session = await issueAuthSession(res, user);
  return sendResponse(res, 201, 'Customer account registered successfully', session);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  const session = await issueAuthSession(res, user);
  return sendResponse(res, 200, 'Logged in successfully', session);
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!incomingToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const hashed = hashToken(incomingToken);
  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user || !user.refreshTokens.includes(hashed)) {
    throw new ApiError(401, 'Refresh token revoked or unrecognized');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account deactivated');
  }

  // Rotate refresh token
  user.refreshTokens = user.refreshTokens.filter((t) => t !== hashed);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokens.push(hashToken(newRefreshToken));
  await user.save();

  const accessToken = signAccessToken(user);
  res.cookie('refreshToken', newRefreshToken, refreshCookieOptions());

  let merchant = null;
  if (user.role === 'merchant') {
    merchant = await Merchant.findOne({ userId: user._id });
  }

  return sendResponse(res, 200, 'Session refreshed', {
    accessToken,
    refreshToken: newRefreshToken,
    user: user.toSafeJSON(),
    merchant,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (incomingToken) {
    try {
      const decoded = verifyRefreshToken(incomingToken);
      const user = await User.findById(decoded.id).select('+refreshTokens');
      if (user) {
        const hashed = hashToken(incomingToken);
        user.refreshTokens = user.refreshTokens.filter((t) => t !== hashed);
        await user.save();
      }
    } catch {
      // Ignore expired token during logout
    }
  }

  res.clearCookie('refreshToken', { path: '/' });
  return sendResponse(res, 200, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req, res) => {
  let merchant = null;
  if (req.user.role === 'merchant') {
    merchant = await Merchant.findOne({ userId: req.user._id });
  }
  return sendResponse(res, 200, 'Profile fetched', {
    user: req.user.toSafeJSON(),
    merchant,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (name) user.name = name;
  if (phone) user.phone = phone;

  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new ApiError(400, 'Current password is incorrect');
    }
    if (newPassword.length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters');
    }
    user.password = newPassword;
  }

  if (req.file) {
    if (user.profileImage?.publicId) {
      await deleteImage(user.profileImage.publicId);
    }
    user.profileImage = await uploadImageBuffer(req.file.buffer, 'sky-store/avatars', req.file.mimetype);
  }

  await user.save();
  return sendResponse(res, 200, 'Profile updated successfully', { user: user.toSafeJSON() });
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { label, fullName, phone, street, city, state, postalCode, country, isDefault } = req.body;

  if (isDefault || user.addresses.length === 0) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  user.addresses.push({
    label: label || 'Home',
    fullName,
    phone,
    street,
    city,
    state,
    postalCode,
    country: country || 'India',
    isDefault: Boolean(isDefault || user.addresses.length === 0),
  });

  await user.save();
  return sendResponse(res, 201, 'Address added', { addresses: user.addresses });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) address[f] = req.body[f];
  });

  if (req.body.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = addr._id.toString() === address._id.toString();
    });
  }

  await user.save();
  return sendResponse(res, 200, 'Address updated', { addresses: user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return sendResponse(res, 200, 'Address removed', { addresses: user.addresses });
});
