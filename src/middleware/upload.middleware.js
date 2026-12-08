const multer = require('multer');
const AppError = require('../utils/AppError');

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const DOCUMENT_MIME_TYPES = new Set(['application/pdf']);

const storage = multer.memoryStorage();

const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter(_req, file, cb) {
    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Only JPG, PNG, and WEBP images are allowed.', 400, 'INVALID_FILE_TYPE'));
    }
    return cb(null, true);
  },
});

const uploadDocument = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (!DOCUMENT_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Only PDF documents are allowed.', 400, 'INVALID_FILE_TYPE'));
    }
    return cb(null, true);
  },
});

module.exports = { uploadImage, uploadDocument };
