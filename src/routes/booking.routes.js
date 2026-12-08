const express = require('express');
const bookingController = require('../controllers/booking.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const {
  createBookingSchema,
  bookingQuoteSchema,
  cancelBookingSchema,
} = require('../validators/booking.validator');

const router = express.Router();

router.use(authenticate);
router.post('/quote', validate({ body: bookingQuoteSchema }), bookingController.getBookingQuote);
router.post('/', validate({ body: createBookingSchema }), bookingController.createBooking);
router.get('/my-bookings', bookingController.getMyBookings);
router.get('/:id/voucher-pdf', bookingController.downloadVoucherPdf);
router.get('/:id', bookingController.getBookingById);
router.post('/:id/cancel', validate({ body: cancelBookingSchema }), bookingController.requestCancellation);

module.exports = router;
