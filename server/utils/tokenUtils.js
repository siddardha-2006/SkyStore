import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const getAccessSecret = () => process.env.JWT_ACCESS_SECRET || 'dev_sky_store_access_secret';
const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || 'dev_sky_store_refresh_secret';

export const signAccessToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email },
    getAccessSecret(),
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );
};

export const signRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), tokenId: crypto.randomUUID() },
    getRefreshSecret(),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
};

export const verifyAccessToken = (token) => jwt.verify(token, getAccessSecret());

export const verifyRefreshToken = (token) => jwt.verify(token, getRefreshSecret());

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});
