const mongoose = require('mongoose');

const BOOKING_STATUSES = [
  'Pending',
  'Enquiry Received',
  'Awaiting Payment',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancellation Requested',
  'Cancelled',
  'Refunded',
];

const PAYMENT_STATUSES = ['Unpaid', 'Pending', 'Paid', 'Failed', 'Partially Refunded', 'Refunded'];

const bookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
      index: true,
    },
    bookingType: {
      type: String,
      enum: ['online', 'enquiry'],
      default: 'online',
    },
    travelDate: {
      type: Date,
      required: true,
      index: true,
    },
    travellers: {
      adults: { type: Number, required: true, min: 1, max: 50 },
      children: { type: Number, default: 0, min: 0, max: 50 },
      infants: { type: Number, default: 0, min: 0, max: 20 },
    },
    customerDetails: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, trim: true, default: '' },
    },
    specialRequirements: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    priceSnapshot: {
      packageTitle: { type: String, required: true },
      packageCode: { type: String, required: true },
      durationDays: { type: Number, required: true },
      durationNights: { type: Number, required: true },
      pricingType: { type: String, required: true },
      basePrice: { type: Number, required: true },
      effectiveUnitPrice: { type: Number, required: true },
      childUnitPrice: { type: Number, required: true },
      taxRatePercent: { type: Number, required: true },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxes: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'offline', 'enquiry'],
      default: 'razorpay',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Pending',
      index: true,
    },
    cancellationDetails: {
      requestedAt: { type: Date, default: null },
      reason: { type: String, trim: true, default: '' },
      reviewedAt: { type: Date, default: null },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      refundAmount: { type: Number, default: 0 },
      refundReference: { type: String, trim: true, default: '' },
      refundedAt: { type: Date, default: null },
      adminNotes: { type: String, trim: true, default: '' },
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ 'customerDetails.email': 1 });

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
