const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

function uploadBufferToCloudinary(buffer, { folder = 'joyfull/media', resourceType = 'image' } = {}) {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend .env.',
      503,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  return new Promise((resolve, reject) => {
    const options = {
      folder,
      resource_type: resourceType,
    };
    if (resourceType === 'image') {
      options.transformation = [{ quality: 'auto', fetch_format: 'auto' }];
    }

    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        return reject(new AppError(`Cloudinary upload failed: ${error.message}`, 502, 'CLOUDINARY_UPLOAD_ERROR'));
      }
      return resolve({
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
      });
    });

    stream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId || !isCloudinaryConfigured) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    return null;
  }
}

module.exports = { uploadBufferToCloudinary, deleteFromCloudinary };
