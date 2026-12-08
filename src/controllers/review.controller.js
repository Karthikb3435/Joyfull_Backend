const Review = require('../models/Review.model');
const Booking = require('../models/Booking.model');
const Package = require('../models/Package.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function recalculatePackageRating(packageId) {
  const stats = await Review.aggregate([
    { $match: { package: packageId, isApproved: true } },
    { $group: { _id: '$package', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avg = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const count = stats[0] ? stats[0].count : 0;
  await Package.updateOne({ _id: packageId }, { averageRating: avg, reviewCount: count });
}

exports.getApprovedReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 12, maxLimit: 50 });
  const [reviews, total] = await Promise.all([
    Review.find({ isApproved: true })
      .populate('user', 'fullName')
      .populate('package', 'title slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ isApproved: true }),
  ]);

  return sendSuccess(res, {
    message: 'Reviews retrieved',
    data: reviews,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getPackageReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ package: req.params.packageId, isApproved: true })
    .populate('user', 'fullName')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Package reviews retrieved',
    data: reviews,
  });
});

exports.createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, title, comment } = req.body;
  const booking = await Booking.findOne({ _id: bookingId, user: req.user._id });

  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  if (booking.bookingStatus !== 'Completed') {
    throw new AppError('You can submit a review once your trip is marked Completed.', 400, 'TRIP_NOT_COMPLETED');
  }

  const existing = await Review.findOne({ user: req.user._id, booking: booking._id });
  if (existing) {
    throw new AppError('You have already reviewed this trip.', 409, 'REVIEW_EXISTS');
  }

  const review = await Review.create({
    user: req.user._id,
    package: booking.package,
    booking: booking._id,
    rating,
    title,
    comment,
    isApproved: false,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you! Your review has been submitted for approval.',
    data: review,
  });
});

exports.getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('package', 'title slug coverImage')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'My reviews retrieved',
    data: reviews,
  });
});

exports.recalculatePackageRating = recalculatePackageRating;
