const express = require('express');
const paymentController = require('../controllers/payment.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { paymentLimiter } = require('../middleware/rateLimit.middleware');
const { createPaymentOrderSchema, verifyPaymentSchema } = require('../validators/booking.validator');

const router = express.Router();

router.post('/webhook', paymentController.handleWebhook);
router.post('/create-order', authenticate, paymentLimiter, validate({ body: createPaymentOrderSchema }), paymentController.createOrder);
router.post('/verify', authenticate, paymentLimiter, validate({ body: verifyPaymentSchema }), paymentController.verifyPayment);
router.get('/my-payments', authenticate, paymentController.getMyPayments);

module.exports = router;
