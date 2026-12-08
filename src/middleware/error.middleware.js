const multer = require('multer');
const env = require('../config/env');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected error occurred';
  let code = err.code || 'INTERNAL_ERROR';
  let details = err.details || undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const fields = Object.keys(err.keyValue || {});
    message = fields.length ? `${fields.join(', ')} already exists.` : 'Duplicate record exists.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'MONGOOSE_VALIDATION_ERROR';
    details = Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message }));
    message = 'Data validation failed';
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds maximum allowed size.' : err.message;
  }

  if (statusCode >= 500) {
    logger.error(err.message, {
      code,
      path: req.originalUrl,
      method: req.method,
      stack: env.isProd ? undefined : err.stack,
    });
    if (env.isProd) {
      message = 'Internal server error. Please try again later.';
      details = undefined;
    }
  } else {
    logger.warn(message, { statusCode, code, path: req.originalUrl });
  }

  return sendError(res, { statusCode, message, code, details });
}

module.exports = { notFoundHandler, errorHandler };
