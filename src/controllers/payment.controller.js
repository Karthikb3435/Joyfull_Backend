const Payment = require('../models/Payment.model');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const paymentService = require('../services/payment.service');

exports.createOrder = asyncHandler(async (req, res) => {
  const result = await paymentService.createRazorpayOrder({
    bookingId: req.body.bookingId,
    user: req.user,
    idempotencyKey: req.body.idempotencyKey,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Razorpay order created',
    data: result,
  });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const result = await paymentService.verifyAndCapturePayment({
    user: req.user,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  return sendSuccess(res, {
    message: 'Payment verified successfully',
    data: result,
  });
});

exports.handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);

  const result = await paymentService.handleRazorpayWebhook({
    rawBody,
    signature,
    payload: req.body,
  });

  return sendSuccess(res, {
    message: 'Webhook processed',
    data: result,
  });
});

exports.getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate('booking', 'bookingReference travelDate bookingStatus totalAmount priceSnapshot')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Customer payment history retrieved',
    data: payments,
  });
});
