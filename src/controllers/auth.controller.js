const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User.model');
const PasswordResetToken = require('../models/PasswordResetToken.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const {
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../middleware/auth.middleware');
const emailService = require('../services/email.service');

exports.register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: 'customer',
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  setAuthCookies(res, accessToken, refreshToken);

  await emailService.sendWelcomeEmail(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: {
      user,
      accessToken,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403, 'ACCOUNT_DISABLED');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  setAuthCookies(res, accessToken, refreshToken);

  const safeUser = user.toJSON();

  return sendSuccess(res, {
    message: 'Login successful',
    data: {
      user: safeUser,
      accessToken,
    },
  });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  if (!token) {
    throw new AppError('Refresh token missing.', 401, 'REFRESH_MISSING');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    clearAuthCookies(res);
    throw new AppError('Invalid or expired refresh token.', 401, 'INVALID_REFRESH');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    clearAuthCookies(res);
    throw new AppError('Account unavailable.', 401, 'UNAUTHORIZED');
  }

  const accessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  setAuthCookies(res, accessToken, newRefreshToken);

  return sendSuccess(res, {
    message: 'Session refreshed',
    data: { user, accessToken },
  });
});

exports.logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Logged out successfully' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user && user.isActive) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await PasswordResetToken.deleteMany({ user: user._id });
    await PasswordResetToken.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    const baseUrl = user.role === 'admin' ? env.ADMIN_URL : env.FRONTEND_URL;
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;
    await emailService.sendPasswordResetEmail(user, resetUrl);
  }

  return sendSuccess(res, {
    message: 'If an account matches that email, a password reset link has been sent.',
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const record = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new AppError('Reset token is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  }

  const user = await User.findById(record.user).select('+passwordHash');
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  user.passwordHash = await User.hashPassword(password);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  return sendSuccess(res, { message: 'Password has been reset successfully. You can now log in.' });
});

exports.getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Current user fetched',
    data: { user: req.user },
  });
});
