const Banner = require('../models/Banner.model');
const Testimonial = require('../models/Testimonial.model');
const FAQ = require('../models/FAQ.model');
const CMSPage = require('../models/CMSPage.model');
const Category = require('../models/Category.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

exports.getSiteConfig = asyncHandler(async (_req, res) => {
  const [settings, banners, testimonials, faqs, categories] = await Promise.all([
    WebsiteSettings.findOne({ singletonKey: 'primary' }).lean(),
    Banner.find({ isActive: true }).sort({ displayOrder: 1, createdAt: 1 }).lean(),
    Testimonial.find({ isActive: true }).sort({ displayOrder: 1, createdAt: -1 }).lean(),
    FAQ.find({ isActive: true }).sort({ displayOrder: 1, createdAt: 1 }).lean(),
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
  ]);

  return sendSuccess(res, {
    message: 'Site configuration retrieved',
    data: {
      settings: settings || {},
      banners,
      testimonials,
      faqs,
      categories,
    },
  });
});

exports.getCmsPageBySlug = asyncHandler(async (req, res) => {
  const page = await CMSPage.findOne({ slug: req.params.slug, isPublished: true }).lean();
  if (!page) {
    throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: 'CMS page retrieved',
    data: page,
  });
});
