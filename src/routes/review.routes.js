const express = require('express');
const reviewController = require('../controllers/review.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { createReviewSchema } = require('../validators/public.validator');

const router = express.Router();

router.get('/', reviewController.getApprovedReviews);
router.get('/package/:packageId', reviewController.getPackageReviews);
router.get('/my-reviews', authenticate, reviewController.getMyReviews);
router.post('/', authenticate, validate({ body: createReviewSchema }), reviewController.createReview);

module.exports = router;
