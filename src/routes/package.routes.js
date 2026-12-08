const express = require('express');
const packageController = require('../controllers/package.controller');

const router = express.Router();

/**
 * @swagger
 * /packages:
 *   get:
 *     summary: List active holiday packages with filters, sort & pagination
 *     tags: [Packages]
 */
router.get('/', packageController.getPackages);
router.get('/featured', packageController.getFeaturedPackages);
router.get('/categories', packageController.getPackageCategories);
router.get('/:slug/itinerary-pdf', packageController.downloadItineraryPdf);
router.get('/:slug', packageController.getPackageBySlug);

module.exports = router;
