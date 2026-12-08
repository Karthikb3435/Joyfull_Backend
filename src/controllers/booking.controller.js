const Booking = require('../models/Booking.model');
const Package = require('../models/Package.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const bookingService = require('../services/booking.service');
const { calculateBookingPricing } = require('../services/pricing.service');
const { generateBookingVoucherPdf } = require('../services/pdf.service');

exports.getBookingQuote = asyncHandler(async (req, res) => {
  const pkg = await Package.findOne({ _id: req.body.packageId, isActive: true, isArchived: false });
  if (!pkg) {
    throw new AppError('Holiday package not found.', 404, 'PACKAGE_NOT_FOUND');
  }

  const pricing = await calculateBookingPricing({
    pkg,
    adults: req.body.adults,
    children: req.body.children || 0,
    couponCode: req.body.couponCode,
  });

  return sendSuccess(res, {
    message: 'Booking quote calculated',
    data: {
      priceSnapshot: pricing.priceSnapshot,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      taxes: pricing.taxes,
      totalAmount: pricing.totalAmount,
      couponApplied: pricing.coupon ? pricing.coupon.code : null,
    },
  });
});

exports.createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking({
    user: req.user,
    payload: req.body,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Booking created successfully',
    data: booking,
  });
});

exports.getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 10, maxLimit: 50 });
  const filter = { user: req.user._id };
  if (req.query.status) {
    filter.bookingStatus = req.query.status;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('package', 'title slug packageCode coverImage durationDays durationNights')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Customer bookings retrieved',
    data: bookings,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
    .populate('package', 'title slug packageCode coverImage durationDays durationNights cancellationPolicy destination')
    .lean();

  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Booking details retrieved',
    data: booking,
  });
});

exports.requestCancellation = asyncHandler(async (req, res) => {
  const booking = await bookingService.requestCancellation({
    bookingId: req.params.id,
    user: req.user,
    reason: req.body.reason,
  });

  return sendSuccess(res, {
    message: 'Cancellation request submitted',
    data: booking,
  });
});

exports.downloadVoucherPdf = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  const [pkg, settings] = await Promise.all([
    Package.findById(booking.package).lean(),
    WebsiteSettings.findOne({ singletonKey: 'primary' }).lean(),
  ]);

  const pdfBuffer = await generateBookingVoucherPdf(booking, pkg, settings);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${booking.bookingReference}-voucher.pdf"`);
  return res.send(pdfBuffer);
});
