const { v2: cloudinary } = require('cloudinary');
const env = require('./env');
const logger = require('./logger');

if (env.hasCloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
} else {
  logger.warn('Cloudinary credentials not configured; image uploads will return a configuration error until set.');
}

module.exports = { cloudinary, isCloudinaryConfigured: env.hasCloudinary };
