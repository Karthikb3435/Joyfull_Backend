const express = require('express');
const adminController = require('../controllers/admin.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { uploadImage, uploadDocument } = require('../middleware/upload.middleware');
const {
  destinationBodySchema,
  packageBodySchema,
  updateBookingStatusSchema,
  recordOfflinePaymentSchema,
  recordRefundSchema,
  updateEnquirySchema,
  couponBodySchema,
} = require('../validators/admin.validator');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Media upload / delete (Cloudinary)
router.post('/media/upload', uploadImage.single('file'), adminController.uploadMedia);
router.post('/media/upload-document', uploadDocument.single('file'), adminController.uploadMedia);
router.delete('/media', adminController.deleteMedia);

// Destinations
router.get('/destinations', adminController.listDestinations);
router.post('/destinations', validate({ body: destinationBodySchema }), adminController.createDestination);
router.patch('/destinations/:id', validate({ body: destinationBodySchema.partial() }), adminController.updateDestination);
router.delete('/destinations/:id', adminController.deleteDestination);

// Packages
router.get('/packages', adminController.listPackages);
router.post('/packages', validate({ body: packageBodySchema }), adminController.createPackage);
router.patch('/packages/:id', validate({ body: packageBodySchema.partial() }), adminController.updatePackage);
router.delete('/packages/:id', adminController.deletePackage);

// Bookings & Reports
router.get('/bookings', adminController.listBookings);
router.get('/bookings/export/csv', adminController.exportBookingsCsv);
router.patch('/bookings/:id/status', validate({ body: updateBookingStatusSchema }), adminController.updateBookingStatus);
router.post('/bookings/:id/offline-payment', validate({ body: recordOfflinePaymentSchema }), adminController.recordOfflinePayment);
router.post('/bookings/:id/refund', validate({ body: recordRefundSchema }), adminController.recordRefund);

// Payments
router.get('/payments', adminController.listPayments);

// Users & Customers
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.patch('/users/:id/toggle-active', adminController.toggleUserActive);
router.post('/admin-users', adminController.createAdminUser);

// Enquiries CRM
router.get('/enquiries', adminController.listEnquiries);
router.patch('/enquiries/:id', validate({ body: updateEnquirySchema }), adminController.updateEnquiry);

// Categories
router.get('/categories', adminController.listCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

// Coupons
router.get('/coupons', adminController.listCoupons);
router.post('/coupons', validate({ body: couponBodySchema }), adminController.createCoupon);
router.patch('/coupons/:id', validate({ body: couponBodySchema.partial() }), adminController.updateCoupon);
router.delete('/coupons/:id', adminController.deleteCoupon);

// Banners
router.get('/banners', adminController.listBanners);
router.post('/banners', adminController.createBanner);
router.patch('/banners/:id', adminController.updateBanner);
router.delete('/banners/:id', adminController.deleteBanner);

// Testimonials
router.get('/testimonials', adminController.listTestimonials);
router.post('/testimonials', adminController.createTestimonial);
router.patch('/testimonials/:id', adminController.updateTestimonial);
router.delete('/testimonials/:id', adminController.deleteTestimonial);

// Reviews
router.get('/reviews', adminController.listReviews);
router.patch('/reviews/:id', adminController.moderateReview);
router.delete('/reviews/:id', adminController.deleteReview);

// Newsletter
router.get('/newsletter', adminController.listNewsletterSubscribers);

// FAQs
router.get('/faqs', adminController.listFaqs);
router.post('/faqs', adminController.createFaq);
router.patch('/faqs/:id', adminController.updateFaq);
router.delete('/faqs/:id', adminController.deleteFaq);

// CMS Pages
router.get('/cms-pages', adminController.listCmsPages);
router.post('/cms-pages', adminController.createCmsPage);
router.patch('/cms-pages/:id', adminController.updateCmsPage);
router.delete('/cms-pages/:id', adminController.deleteCmsPage);

// Website Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);
router.patch('/settings', adminController.updateSettings);

module.exports = router;
