const Destination = require('../models/Destination.model');
const Package = require('../models/Package.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

exports.getDestinations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { isActive: true, isArchived: false };

  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ name: regex }, { country: regex }, { summary: regex }, { category: regex }];
  }
  if (req.query.country) {
    filter.country = new RegExp(`^${String(req.query.country).trim()}$`, 'i');
  }
  if (req.query.category) {
    filter.category = new RegExp(`^${String(req.query.category).trim()}$`, 'i');
  }
  if (req.query.domestic === 'true') {
    filter.isDomestic = true;
  } else if (req.query.domestic === 'false') {
    filter.isDomestic = false;
  }
  if (req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  const [destinations, total, countries] = await Promise.all([
    Destination.find(filter).sort({ isFeatured: -1, createdAt: 1 }).skip(skip).limit(limit).lean(),
    Destination.countDocuments(filter),
    Destination.distinct('country', { isActive: true, isArchived: false }),
  ]);

  return sendSuccess(res, {
    message: 'Destinations retrieved',
    data: destinations,
    meta: {
      ...buildPaginationMeta(total, page, limit),
      countries: countries.sort(),
    },
  });
});

exports.getFeaturedDestinations = asyncHandler(async (_req, res) => {
  const destinations = await Destination.find({ isActive: true, isArchived: false, isFeatured: true })
    .sort({ createdAt: 1 })
    .limit(12)
    .lean();

  return sendSuccess(res, {
    message: 'Featured destinations retrieved',
    data: destinations,
  });
});

exports.getDestinationBySlug = asyncHandler(async (req, res) => {
  const destination = await Destination.findOne({
    slug: req.params.slug,
    isActive: true,
    isArchived: false,
  }).lean();

  if (!destination) {
    throw new AppError('Destination not found.', 404, 'DESTINATION_NOT_FOUND');
  }

  const [packages, relatedDestinations] = await Promise.all([
    Package.find({ destination: destination._id, isActive: true, isArchived: false })
      .sort({ isFeatured: -1, price: 1 })
      .lean(),
    Destination.find({
      _id: { $ne: destination._id },
      isActive: true,
      isArchived: false,
      isDomestic: destination.isDomestic,
    })
      .limit(4)
      .lean(),
  ]);

  return sendSuccess(res, {
    message: 'Destination retrieved',
    data: {
      destination,
      packages,
      relatedDestinations,
    },
  });
});
