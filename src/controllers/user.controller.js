const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

exports.getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Profile fetched',
    data: { user: req.user },
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.fullName !== undefined) updates.fullName = req.body.fullName;
  if (req.body.phone !== undefined) updates.phone = req.body.phone;
  if (req.body.address !== undefined) updates.address = req.body.address;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user },
  });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400, 'WRONG_PASSWORD');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  return sendSuccess(res, { message: 'Password updated successfully.' });
});
