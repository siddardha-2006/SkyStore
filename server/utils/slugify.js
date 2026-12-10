import crypto from 'crypto';

export const slugify = (text = '') => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

export const uniqueSlug = (text = '') => {
  const base = slugify(text) || 'item';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
};
