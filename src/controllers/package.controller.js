const Package = require('../models/Package.model');
const Destination = require('../models/Destination.model');
const Review = require('../models/Review.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { generatePackageItineraryPdf } = require('../services/pdf.service');

exports.getPackages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 12, maxLimit: 50 });
  const filter = { isActive: true, isArchived: false };

  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    const matchingDestinations = await Destination.find({ name: regex }, '_id').lean();
    const destIds = matchingDestinations.map((d) => d._id);
    filter.$or = [
      { title: regex },
      { summary: regex },
      { packageCode: regex },
      { category: regex },
      ...(destIds.length ? [{ destination: { $in: destIds } }] : []),
    ];
  }

  if (req.query.destination) {
    const destQuery = String(req.query.destination).trim();
    const destDoc = await Destination.findOne({
      $or: [{ slug: destQuery.toLowerCase() }, { name: new RegExp(`^${destQuery}$`, 'i') }],
    }).lean();
    if (destDoc) {
      filter.destination = destDoc._id;
    } else if (/^[0-9a-fA-F]{24}$/.test(destQuery)) {
      filter.destination = destQuery;
    } else {
      return sendSuccess(res, {
        message: 'Packages retrieved',
        data: [],
        meta: buildPaginationMeta(0, page, limit),
      });
    }
  }

  if (req.query.category) {
    filter.category = String(req.query.category).trim();
  }

  if (req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  if (req.query.discounted === 'true') {
    filter.discountedPrice = { $ne: null, $gt: 0 };
    filter.$expr = { $lt: ['$discountedPrice', '$price'] };
  }

  if (req.query.minPrice || req.query.maxPrice) {
    filter.price = {};
    if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
  }

  if (req.query.minDays || req.query.maxDays) {
    filter.durationDays = {};
    if (req.query.minDays) filter.durationDays.$gte = Number(req.query.minDays);
    if (req.query.maxDays) filter.durationDays.$lte = Number(req.query.maxDays);
  }

  let sortOption = { isFeatured: -1, createdAt: -1 };
  if (req.query.sort === 'price_asc') sortOption = { price: 1 };
  else if (req.query.sort === 'price_desc') sortOption = { price: -1 };
  else if (req.query.sort === 'duration_asc') sortOption = { durationDays: 1 };
  else if (req.query.sort === 'rating_desc') sortOption = { averageRating: -1 };

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate('destination', 'name slug country isDomestic coverImage')
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean({ virtuals: true }),
    Package.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Packages retrieved',
    data: packages,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getFeaturedPackages = asyncHandler(async (_req, res) => {
  const packages = await Package.find({ isActive: true, isArchived: false, isFeatured: true })
    .populate('destination', 'name slug country isDomestic')
    .sort({ createdAt: -1 })
    .limit(12)
    .lean({ virtuals: true });

  return sendSuccess(res, {
    message: 'Featured packages retrieved',
    data: packages,
  });
});

exports.getPackageCategories = asyncHandler(async (_req, res) => {
  const stats = await Package.aggregate([
    { $match: { isActive: true, isArchived: false } },
    { $group: { _id: '$category', count: { $sum: 1 }, minPrice: { $min: '$price' } } },
    { $sort: { count: -1 } },
  ]);

  return sendSuccess(res, {
    message: 'Package categories retrieved',
    data: stats.map((s) => ({ category: s._id, count: s.count, minPrice: s.minPrice })),
  });
});

exports.getPackageBySlug = asyncHandler(async (req, res) => {
  const pkg = await Package.findOne({
    slug: req.params.slug,
    isActive: true,
    isArchived: false,
  })
    .populate('destination')
    .lean({ virtuals: true });

  if (!pkg) {
    throw new AppError('Holiday package not found.', 404, 'PACKAGE_NOT_FOUND');
  }

  const [reviews, relatedPackages] = await Promise.all([
    Review.find({ package: pkg._id, isApproved: true })
      .populate('user', 'fullName')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Package.find({
      _id: { $ne: pkg._id },
      isActive: true,
      isArchived: false,
      $or: [{ category: pkg.category }, { destination: pkg.destination?._id }],
    })
      .populate('destination', 'name slug country')
      .limit(4)
      .lean({ virtuals: true }),
  ]);

  return sendSuccess(res, {
    message: 'Package retrieved',
    data: {
      package: pkg,
      reviews,
      relatedPackages,
    },
  });
});

exports.downloadItineraryPdf = asyncHandler(async (req, res) => {
  const pkg = await Package.findOne({
    slug: req.params.slug,
    isActive: true,
    isArchived: false,
  }).lean();

  if (!pkg) {
    throw new AppError('Holiday package not found.', 404, 'PACKAGE_NOT_FOUND');
  }

  if (pkg.itineraryPdf?.url) {
    return res.redirect(pkg.itineraryPdf.url);
  }

  const settings = await WebsiteSettings.findOne({ singletonKey: 'primary' }).lean();
  const pdfBuffer = await generatePackageItineraryPdf(pkg, settings);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${pkg.slug}-itinerary.pdf"`);
  return res.send(pdfBuffer);
});
