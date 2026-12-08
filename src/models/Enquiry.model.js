const mongoose = require('mongoose');

const ENQUIRY_STATUSES = ['New', 'Contacted', 'Follow-up Required', 'Converted', 'Closed'];

const enquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 25,
    },
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      default: null,
    },
    destinationName: {
      type: String,
      trim: true,
      default: '',
    },
    travelType: {
      type: String,
      trim: true,
      default: '',
    },
    travellers: {
      type: Number,
      min: 1,
      default: null,
    },
    preferredDate: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      enum: ['contact_us', 'package_enquiry', 'custom_tour', 'hero_planner', 'whatsapp_click'],
      default: 'contact_us',
      index: true,
    },
    subject: {
      type: String,
      trim: true,
      default: 'General Travel Enquiry',
      maxlength: 200,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: 'New',
      index: true,
    },
    internalNotes: [
      {
        note: { type: String, required: true, trim: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        addedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

enquirySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
module.exports.ENQUIRY_STATUSES = ENQUIRY_STATUSES;
