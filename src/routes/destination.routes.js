const express = require('express');
const destinationController = require('../controllers/destination.controller');

const router = express.Router();

/**
 * @swagger
 * /destinations:
 *   get:
 *     summary: List active destinations with search and filters
 *     tags: [Destinations]
 */
router.get('/', destinationController.getDestinations);
router.get('/featured', destinationController.getFeaturedDestinations);
router.get('/:slug', destinationController.getDestinationBySlug);

module.exports = router;
