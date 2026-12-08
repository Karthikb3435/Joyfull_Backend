const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['razorpay', 'offline'],
      required: true,
    },
    providerOrderId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    providerPaymentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    method: {
      type: String,
      trim: true,
      default: 'online',
    },
    status: {
      type: String,
      enum: ['Created', 'Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'],
      default: 'Created',
      index: true,
    },
    signatureVerified: {
      type: Boolean,
      default: false,
    },
    offlineReference: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    refundDetails: {
      refundId: { type: String, trim: true, default: '' },
      amount: { type: Number, default: 0 },
      reason: { type: String, trim: true, default: '' },
      refundedAt: { type: Date, default: null },
      recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    webhookEvents: [
      {
        event: { type: String },
        receivedAt: { type: Date, default: Date.now },
        payloadSummary: { type: String },
      },
    ],
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
