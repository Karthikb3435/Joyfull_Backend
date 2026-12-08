const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('../config/swagger');

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const destinationRoutes = require('./destination.routes');
const packageRoutes = require('./package.routes');
const bookingRoutes = require('./booking.routes');
const paymentRoutes = require('./payment.routes');
const reviewRoutes = require('./review.routes');
const enquiryRoutes = require('./enquiry.routes');
const siteConfigRoutes = require('./siteConfig.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/destinations', destinationRoutes);
router.use('/packages', packageRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/enquiries', enquiryRoutes);
router.use('/site-config', siteConfigRoutes);
router.use('/admin', adminRoutes);

router.get('/docs.json', (_req, res) => res.json(swaggerSpec));
router.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'JOYFULL HITECH TRAVELS API Docs' }));

module.exports = router;
