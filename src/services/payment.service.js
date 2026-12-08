const crypto = require('crypto');
const Booking = require('../models/Booking.model');
const Payment = require('../models/Payment.model');
const AppError = require('../utils/AppError');
const {
  razorpayClient,
  isRazorpayConfigured,
  razorpayKeyId,
  razorpayKeySecret,
  razorpayWebhookSecret,
} = require('../config/razorpay');
const emailService = require('./email.service');

async function createRazorpayOrder({ bookingId, user, idempotencyKey }) {
  if (!isRazorpayConfigured || !razorpayClient) {
    throw new AppError(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend .env.',
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }

  const booking = await Booking.findOne({ _id: bookingId, user: user._id });
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  if (booking.paymentStatus === 'Paid') {
    throw new AppError('This booking has already been paid.', 400, 'ALREADY_PAID');
  }

  if (idempotencyKey) {
    const existing = await Payment.findOne({ idempotencyKey, booking: booking._id });
    if (existing && existing.providerOrderId) {
      return {
        orderId: existing.providerOrderId,
        amount: Math.round(existing.amount * 100),
        currency: existing.currency,
        keyId: razorpayKeyId,
        bookingReference: booking.bookingReference,
        paymentId: existing._id,
      };
    }
  }

  const amountInPaise = Math.round(Number(booking.totalAmount) * 100);
  const order = await razorpayClient.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: booking.bookingReference,
    notes: {
      bookingId: booking._id.toString(),
      bookingReference: booking.bookingReference,
      customerEmail: booking.customerDetails.email,
    },
  });

  const payment = await Payment.create({
    booking: booking._id,
    user: user._id,
    provider: 'razorpay',
    providerOrderId: order.id,
    idempotencyKey: idempotencyKey || `${booking._id.toString()}-${order.id}`,
    amount: booking.totalAmount,
    currency: 'INR',
    method: 'razorpay',
    status: 'Created',
  });

  booking.paymentMethod = 'razorpay';
  booking.paymentStatus = 'Pending';
  await booking.save();

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: razorpayKeyId,
    bookingReference: booking.bookingReference,
    paymentId: payment._id,
  };
}

function verifyRazorpaySignature(orderId, paymentId, signature) {
  if (!razorpayKeySecret) {
    throw new AppError('Razorpay secret not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
  }
  const body = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac('sha256', razorpayKeySecret).update(body).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
}

async function verifyAndCapturePayment({ user, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const payment = await Payment.findOne({ providerOrderId: razorpayOrderId, user: user._id });
  if (!payment) {
    throw new AppError('Payment order record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (payment.status === 'Paid' && payment.providerPaymentId === razorpayPaymentId) {
    const booking = await Booking.findById(payment.booking);
    return { booking, payment, alreadyVerified: true };
  }

  const isValid = verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
  if (!isValid) {
    payment.status = 'Failed';
    await payment.save();
    await Booking.updateOne({ _id: payment.booking }, { paymentStatus: 'Failed' });
    throw new AppError('Invalid payment signature verification.', 400, 'INVALID_PAYMENT_SIGNATURE');
  }

  payment.providerPaymentId = razorpayPaymentId;
  payment.signatureVerified = true;
  payment.status = 'Paid';
  await payment.save();

  const booking = await Booking.findById(payment.booking);
  if (booking) {
    booking.paymentStatus = 'Paid';
    booking.bookingStatus = 'Confirmed';
    booking.statusHistory.push({
      status: 'Confirmed',
      note: `Online payment verified (${razorpayPaymentId})`,
      updatedBy: user._id,
    });
    await booking.save();
    await emailService.sendPaymentConfirmedEmail(booking, payment);
    await emailService.sendBookingConfirmedEmail(booking);
  }

  return { booking, payment, alreadyVerified: false };
}

async function handleRazorpayWebhook({ rawBody, signature, payload }) {
  if (!razorpayWebhookSecret) {
    throw new AppError('Razorpay webhook secret not configured.', 503, 'WEBHOOK_NOT_CONFIGURED');
  }

  const expected = crypto.createHmac('sha256', razorpayWebhookSecret).update(rawBody).digest('hex');
  if (!signature || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)))) {
    throw new AppError('Invalid Razorpay webhook signature.', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = payload?.event;
  const entity = payload?.payload?.payment?.entity;
  if (!entity?.order_id) {
    return { handled: false, event };
  }

  const payment = await Payment.findOne({ providerOrderId: entity.order_id });
  if (!payment) {
    return { handled: false, event };
  }

  payment.webhookEvents.push({
    event,
    payloadSummary: `${entity.id || ''} | ${entity.status || ''}`,
  });

  if (event === 'payment.captured' && payment.status !== 'Paid') {
    payment.providerPaymentId = entity.id;
    payment.signatureVerified = true;
    payment.status = 'Paid';
    payment.method = entity.method || 'razorpay';
    await payment.save();

    const booking = await Booking.findById(payment.booking);
    if (booking && booking.paymentStatus !== 'Paid') {
      booking.paymentStatus = 'Paid';
      booking.bookingStatus = 'Confirmed';
      booking.statusHistory.push({
        status: 'Confirmed',
        note: `Captured via Razorpay webhook (${entity.id})`,
      });
      await booking.save();
      await emailService.sendPaymentConfirmedEmail(booking, payment);
    }
  } else if (event === 'payment.failed' && payment.status !== 'Paid') {
    payment.status = 'Failed';
    await payment.save();
    await Booking.updateOne({ _id: payment.booking }, { paymentStatus: 'Failed' });
  } else {
    await payment.save();
  }

  return { handled: true, event };
}

module.exports = {
  createRazorpayOrder,
  verifyAndCapturePayment,
  handleRazorpayWebhook,
};
