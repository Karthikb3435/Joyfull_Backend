const User = require('../models/User.model');
const Destination = require('../models/Destination.model');
const Package = require('../models/Package.model');
const Booking = require('../models/Booking.model');
const Payment = require('../models/Payment.model');
const Enquiry = require('../models/Enquiry.model');
const Category = require('../models/Category.model');
const Coupon = require('../models/Coupon.model');
const Banner = require('../models/Banner.model');
const Testimonial = require('../models/Testimonial.model');
const Review = require('../models/Review.model');
const Newsletter = require('../models/Newsletter.model');
const FAQ = require('../models/FAQ.model');
const CMSPage = require('../models/CMSPage.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');

const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { generateUniqueSlug } = require('../utils/slugifyHelper');
const { generatePackageCode } = require('../utils/referenceGenerator');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../services/cloudinary.service');
const emailService = require('../services/email.service');
const { recalculatePackageRating } = require('./review.controller');

// ===================== DASHBOARD ANALYTICS =====================
exports.getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalCustomers,
    totalDestinations,
    totalPackages,
    totalBookings,
    confirmedBookings,
    pendingBookings,
    cancelledBookings,
    newEnquiries,
    revenueAgg,
    monthlyStats,
    recentBookings,
    popularPackages,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Destination.countDocuments({ isArchived: false }),
    Package.countDocuments({ isArchived: false }),
    Booking.countDocuments(),
    Booking.countDocuments({ bookingStatus: { $in: ['Confirmed', 'In Progress', 'Completed'] } }),
    Booking.countDocuments({ bookingStatus: { $in: ['Pending', 'Enquiry Received', 'Awaiting Payment', 'Cancellation Requested'] } }),
    Booking.countDocuments({ bookingStatus: { $in: ['Cancelled', 'Refunded'] } }),
    Enquiry.countDocuments({ status: 'New' }),
    Payment.aggregate([
      { $match: { status: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          bookingsCount: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Booking.find()
      .populate('package', 'title slug')
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Booking.aggregate([
      { $group: { _id: '$package', bookingsCount: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { bookingsCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'packages',
          localField: '_id',
          foreignField: '_id',
          as: 'packageInfo',
        },
      },
      { $unwind: { path: '$packageInfo', preserveNullAndEmptyArrays: true } },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return sendSuccess(res, {
    message: 'Admin dashboard statistics retrieved',
    data: {
      kpis: {
        totalCustomers,
        totalDestinations,
        totalPackages,
        totalBookings,
        confirmedBookings,
        pendingBookings,
        cancelledBookings,
        newEnquiries,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      },
      monthlyStats: monthlyStats.map((m) => ({
        label: `${monthNames[(m._id.month - 1) % 12]} ${m._id.year}`,
        bookings: m.bookingsCount,
        revenue: m.revenue,
      })),
      recentBookings,
      popularPackages: popularPackages.map((p) => ({
        packageId: p._id,
        title: p.packageInfo?.title || 'Package',
        slug: p.packageInfo?.slug || '',
        bookingsCount: p.bookingsCount,
        revenue: p.revenue,
      })),
    },
  });
});

// ===================== CLOUDINARY MEDIA UPLOAD =====================
exports.uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file provided.', 400, 'FILE_REQUIRED');
  }
  const folder = req.body.folder || 'joyfull/general';
  const resourceType = req.file.mimetype === 'application/pdf' ? 'raw' : 'image';
  const result = await uploadBufferToCloudinary(req.file.buffer, { folder, resourceType });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Media uploaded successfully',
    data: result,
  });
});

exports.deleteMedia = asyncHandler(async (req, res) => {
  const { publicId, resourceType } = req.body;
  if (!publicId) {
    throw new AppError('publicId is required.', 400, 'PUBLIC_ID_REQUIRED');
  }
  await deleteFromCloudinary(publicId, resourceType || 'image');
  return sendSuccess(res, { message: 'Media deleted' });
});

// ===================== DESTINATIONS CRUD =====================
exports.listDestinations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = { isArchived: false };
  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ name: regex }, { country: regex }, { category: regex }];
  }

  const [items, total] = await Promise.all([
    Destination.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Destination.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Admin destinations retrieved',
    data: items,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.createDestination = asyncHandler(async (req, res) => {
  const slug = await generateUniqueSlug(Destination, req.body.name);
  const destination = await Destination.create({ ...req.body, slug });
  return sendSuccess(res, { statusCode: 201, message: 'Destination created', data: destination });
});

exports.updateDestination = asyncHandler(async (req, res) => {
  const existing = await Destination.findById(req.params.id);
  if (!existing) throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');

  const updates = { ...req.body };
  if (updates.name && updates.name !== existing.name) {
    updates.slug = await generateUniqueSlug(Destination, updates.name, existing._id);
  }

  const updated = await Destination.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  return sendSuccess(res, { message: 'Destination updated', data: updated });
});

exports.deleteDestination = asyncHandler(async (req, res) => {
  const linkedPackage = await Package.exists({ destination: req.params.id, isArchived: false });
  if (linkedPackage) {
    const archived = await Destination.findByIdAndUpdate(
      req.params.id,
      { isArchived: true, isActive: false },
      { new: true }
    );
    if (!archived) throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
    return sendSuccess(res, { message: 'Destination archived (linked to existing packages)', data: archived });
  }

  const deleted = await Destination.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
  return sendSuccess(res, { message: 'Destination deleted' });
});

// ===================== PACKAGES CRUD =====================
exports.listPackages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = { isArchived: false };
  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ title: regex }, { packageCode: regex }, { category: regex }];
  }

  const [items, total] = await Promise.all([
    Package.find(filter).populate('destination', 'name slug country').sort({ createdAt: -1 }).skip(skip).limit(limit).lean({ virtuals: true }),
    Package.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Admin packages retrieved',
    data: items,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.createPackage = asyncHandler(async (req, res) => {
  const slug = await generateUniqueSlug(Package, req.body.title);
  const packageCode = req.body.packageCode ? req.body.packageCode.toUpperCase() : generatePackageCode('JHT');
  const pkg = await Package.create({ ...req.body, slug, packageCode });
  return sendSuccess(res, { statusCode: 201, message: 'Package created', data: pkg });
});

exports.updatePackage = asyncHandler(async (req, res) => {
  const existing = await Package.findById(req.params.id);
  if (!existing) throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');

  const updates = { ...req.body };
  if (updates.title && updates.title !== existing.title) {
    updates.slug = await generateUniqueSlug(Package, updates.title, existing._id);
  }
  if (Array.isArray(updates.itinerary)) {
    updates.itinerary = updates.itinerary.map((item, idx) => ({
      ...item,
      dayNumber: idx + 1,
    }));
  }

  const updated = await Package.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).populate('destination', 'name slug country');
  return sendSuccess(res, { message: 'Package updated', data: updated });
});

exports.deletePackage = asyncHandler(async (req, res) => {
  const hasBookings = await Booking.exists({ package: req.params.id });
  if (hasBookings) {
    const archived = await Package.findByIdAndUpdate(
      req.params.id,
      { isArchived: true, isActive: false },
      { new: true }
    );
    if (!archived) throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');
    return sendSuccess(res, { message: 'Package archived to preserve booking history', data: archived });
  }

  const deleted = await Package.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');
  return sendSuccess(res, { message: 'Package deleted' });
});

// ===================== BOOKINGS & PAYMENTS =====================
exports.listBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.bookingStatus = req.query.status;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [
      { bookingReference: regex },
      { 'customerDetails.fullName': regex },
      { 'customerDetails.email': regex },
      { 'customerDetails.phone': regex },
    ];
  }
  if (req.query.fromDate || req.query.toDate) {
    filter.travelDate = {};
    if (req.query.fromDate) filter.travelDate.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.travelDate.$lte = new Date(req.query.toDate);
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('package', 'title slug packageCode')
      .populate('user', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Admin bookings retrieved',
    data: bookings,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');

  booking.bookingStatus = req.body.bookingStatus;
  if (req.body.bookingStatus === 'Cancelled' || req.body.bookingStatus === 'Refunded') {
    booking.cancellationDetails.reviewedAt = new Date();
    booking.cancellationDetails.reviewedBy = req.user._id;
    booking.cancellationDetails.adminNotes = req.body.note || '';
  }
  booking.statusHistory.push({
    status: req.body.bookingStatus,
    note: req.body.note || 'Updated by administrator',
    updatedBy: req.user._id,
  });

  await booking.save();

  if (req.body.bookingStatus === 'Confirmed') {
    await emailService.sendBookingConfirmedEmail(booking);
  } else {
    await emailService.sendBookingStatusEmail(
      booking,
      `Your booking status has been updated to "${booking.bookingStatus}". ${req.body.note || ''}`
    );
  }

  return sendSuccess(res, { message: 'Booking status updated', data: booking });
});

exports.recordOfflinePayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');

  const payment = await Payment.create({
    booking: booking._id,
    user: booking.user,
    provider: 'offline',
    amount: req.body.amount,
    currency: 'INR',
    method: req.body.method,
    status: 'Paid',
    signatureVerified: true,
    offlineReference: req.body.offlineReference,
    notes: req.body.notes,
  });

  booking.paymentMethod = 'offline';
  booking.paymentStatus = 'Paid';
  if (['Pending', 'Enquiry Received', 'Awaiting Payment'].includes(booking.bookingStatus)) {
    booking.bookingStatus = 'Confirmed';
  }
  booking.statusHistory.push({
    status: booking.bookingStatus,
    note: `Offline payment recorded (${req.body.offlineReference})`,
    updatedBy: req.user._id,
  });
  await booking.save();

  await emailService.sendPaymentConfirmedEmail(booking, payment);

  return sendSuccess(res, { statusCode: 201, message: 'Offline payment recorded', data: { booking, payment } });
});

exports.recordRefund = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');

  const isFullRefund = req.body.refundAmount >= booking.totalAmount;
  booking.paymentStatus = isFullRefund ? 'Refunded' : 'Partially Refunded';
  booking.bookingStatus = 'Refunded';
  booking.cancellationDetails.refundAmount = req.body.refundAmount;
  booking.cancellationDetails.refundReference = req.body.refundReference;
  booking.cancellationDetails.refundedAt = new Date();
  booking.cancellationDetails.reviewedAt = new Date();
  booking.cancellationDetails.reviewedBy = req.user._id;
  booking.cancellationDetails.adminNotes = req.body.reason || '';
  booking.statusHistory.push({
    status: 'Refunded',
    note: `Refund of INR ${req.body.refundAmount} recorded (${req.body.refundReference})`,
    updatedBy: req.user._id,
  });
  await booking.save();

  await Payment.updateMany(
    { booking: booking._id, status: 'Paid' },
    {
      status: isFullRefund ? 'Refunded' : 'Partially Refunded',
      refundDetails: {
        refundId: req.body.refundReference,
        amount: req.body.refundAmount,
        reason: req.body.reason,
        refundedAt: new Date(),
        recordedBy: req.user._id,
      },
    }
  );

  await emailService.sendBookingStatusEmail(
    booking,
    `A refund of INR ${Number(req.body.refundAmount).toLocaleString('en-IN')} (Ref: ${req.body.refundReference}) has been processed.`
  );

  return sendSuccess(res, { message: 'Refund recorded', data: booking });
});

exports.exportBookingsCsv = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find()
    .populate('package', 'title packageCode')
    .sort({ createdAt: -1 })
    .lean();

  const header = [
    'Booking Reference',
    'Customer Name',
    'Email',
    'Phone',
    'Package',
    'Travel Date',
    'Adults',
    'Children',
    'Total Amount',
    'Payment Method',
    'Payment Status',
    'Booking Status',
    'Created At',
  ];

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = bookings.map((b) =>
    [
      b.bookingReference,
      b.customerDetails?.fullName,
      b.customerDetails?.email,
      b.customerDetails?.phone,
      b.priceSnapshot?.packageTitle || b.package?.title,
      new Date(b.travelDate).toISOString().slice(0, 10),
      b.travellers?.adults,
      b.travellers?.children,
      b.totalAmount,
      b.paymentMethod,
      b.paymentStatus,
      b.bookingStatus,
      new Date(b.createdAt).toISOString(),
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="joyfull-bookings-report.csv"');
  return res.send(csv);
});

exports.listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.provider) filter.provider = req.query.provider;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('booking', 'bookingReference bookingStatus')
      .populate('user', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Payments retrieved',
    data: payments,
    meta: buildPaginationMeta(total, page, limit),
  });
});

// ===================== CUSTOMERS & ADMIN USERS =====================
exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Users retrieved',
    data: users,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const bookings = await Booking.find({ user: user._id })
    .populate('package', 'title slug')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, { message: 'User profile & bookings retrieved', data: { user, bookings } });
});

exports.toggleUserActive = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own admin account.', 400, 'SELF_DEACTIVATE');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();
  return sendSuccess(res, { message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: user });
});

exports.createAdminUser = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');

  const passwordHash = await User.hashPassword(password);
  const admin = await User.create({
    fullName,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    role: 'admin',
    emailVerified: true,
  });

  return sendSuccess(res, { statusCode: 201, message: 'Admin user created', data: admin });
});

// ===================== ENQUIRIES CRM =====================
exports.listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { subject: regex }];
  }

  const [items, total] = await Promise.all([
    Enquiry.find(filter).populate('package', 'title slug').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Enquiries retrieved',
    data: items,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.updateEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new AppError('Enquiry not found', 404, 'ENQUIRY_NOT_FOUND');

  if (req.body.status) enquiry.status = req.body.status;
  if (req.body.note) {
    enquiry.internalNotes.push({ note: req.body.note, addedBy: req.user._id });
  }
  await enquiry.save();
  return sendSuccess(res, { message: 'Enquiry updated', data: enquiry });
});

// ===================== CATEGORIES, COUPONS, BANNERS, TESTIMONIALS, FAQS, CMS, REVIEWS, NEWSLETTER, SETTINGS =====================
exports.listCategories = asyncHandler(async (_req, res) => {
  const data = await Category.find().sort({ displayOrder: 1, name: 1 }).lean();
  return sendSuccess(res, { data });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const slug = await generateUniqueSlug(Category, req.body.name);
  const item = await Category.create({ ...req.body, slug });
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const item = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('Category not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'Category deleted' });
});

exports.listCoupons = asyncHandler(async (_req, res) => {
  const data = await Coupon.find().sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { data });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const item = await Coupon.create(req.body);
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateCoupon = asyncHandler(async (req, res) => {
  const item = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('Coupon not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'Coupon deleted' });
});

exports.listBanners = asyncHandler(async (_req, res) => {
  const data = await Banner.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, { data });
});

exports.createBanner = asyncHandler(async (req, res) => {
  const item = await Banner.create(req.body);
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateBanner = asyncHandler(async (req, res) => {
  const item = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('Banner not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteBanner = asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'Banner deleted' });
});

exports.listTestimonials = asyncHandler(async (_req, res) => {
  const data = await Testimonial.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, { data });
});

exports.createTestimonial = asyncHandler(async (req, res) => {
  const item = await Testimonial.create(req.body);
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateTestimonial = asyncHandler(async (req, res) => {
  const item = await Testimonial.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('Testimonial not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteTestimonial = asyncHandler(async (req, res) => {
  await Testimonial.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'Testimonial deleted' });
});

exports.listReviews = asyncHandler(async (_req, res) => {
  const data = await Review.find()
    .populate('user', 'fullName email')
    .populate('package', 'title slug')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, { data });
});

exports.moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isApproved: Boolean(req.body.isApproved) },
    { new: true }
  );
  if (!review) throw new AppError('Review not found', 404);
  await recalculatePackageRating(review.package);
  return sendSuccess(res, { message: 'Review moderation updated', data: review });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (review) await recalculatePackageRating(review.package);
  return sendSuccess(res, { message: 'Review deleted' });
});

exports.listNewsletterSubscribers = asyncHandler(async (_req, res) => {
  const data = await Newsletter.find().sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { data });
});

exports.listFaqs = asyncHandler(async (_req, res) => {
  const data = await FAQ.find().sort({ displayOrder: 1, createdAt: 1 }).lean();
  return sendSuccess(res, { data });
});

exports.createFaq = asyncHandler(async (req, res) => {
  const item = await FAQ.create(req.body);
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateFaq = asyncHandler(async (req, res) => {
  const item = await FAQ.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('FAQ not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteFaq = asyncHandler(async (req, res) => {
  await FAQ.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'FAQ deleted' });
});

exports.listCmsPages = asyncHandler(async (_req, res) => {
  const data = await CMSPage.find().sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { data });
});

exports.createCmsPage = asyncHandler(async (req, res) => {
  const slug = req.body.slug || (await generateUniqueSlug(CMSPage, req.body.title));
  const item = await CMSPage.create({ ...req.body, slug });
  return sendSuccess(res, { statusCode: 201, data: item });
});

exports.updateCmsPage = asyncHandler(async (req, res) => {
  const item = await CMSPage.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new AppError('CMS page not found', 404);
  return sendSuccess(res, { data: item });
});

exports.deleteCmsPage = asyncHandler(async (req, res) => {
  await CMSPage.findByIdAndDelete(req.params.id);
  return sendSuccess(res, { message: 'CMS page deleted' });
});

exports.getSettings = asyncHandler(async (_req, res) => {
  let settings = await WebsiteSettings.findOne({ singletonKey: 'primary' }).lean();
  if (!settings) {
    settings = await WebsiteSettings.create({ singletonKey: 'primary' });
  }
  return sendSuccess(res, { data: settings });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const updated = await WebsiteSettings.findOneAndUpdate(
    { singletonKey: 'primary' },
    { ...req.body, singletonKey: 'primary' },
    { upsert: true, new: true, runValidators: true }
  );
  return sendSuccess(res, { message: 'Website settings updated', data: updated });
});
