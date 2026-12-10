import { v2 as cloudinary } from 'cloudinary';

export const configureCloudinary = () => {
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    return true;
  }
  return false;
};

export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
  );
};

export const uploadImageBuffer = async (buffer, folder = 'sky-store/products', mimetype = 'image/jpeg') => {
  if (isCloudinaryConfigured()) {
    configureCloudinary();
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({ url: result.secure_url, publicId: result.public_id });
        }
      );
      stream.end(buffer);
    });
  }

  // Fallback for local dev when Cloudinary keys are not yet populated: inline safe base64 data URI
  const base64 = buffer.toString('base64');
  return {
    url: `data:${mimetype};base64,${base64}`,
    publicId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
};

export const deleteImage = async (publicId) => {
  if (!publicId || publicId.startsWith('local-') || !isCloudinaryConfigured()) return;
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId).catch(() => {});
};

export default cloudinary;
