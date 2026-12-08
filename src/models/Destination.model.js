const mongoose = require('mongoose');

const imageAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
    alt: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Domestic',
      index: true,
    },
    isDomestic: {
      type: Boolean,
      default: true,
      index: true,
    },
    summary: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    coverImage: {
      type: imageAssetSchema,
      required: true,
    },
    gallery: {
      type: [imageAssetSchema],
      default: [],
    },
    attractions: {
      type: [String],
      default: [],
    },
    bestTimeToVisit: {
      type: String,
      trim: true,
      default: 'October to March',
    },
    travelInfo: {
      currency: { type: String, trim: true, default: '' },
      language: { type: String, trim: true, default: '' },
      idealDuration: { type: String, trim: true, default: '4 - 6 Days' },
      visaInfo: { type: String, trim: true, default: '' },
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '' },
      metaDescription: { type: String, trim: true, default: '' },
      keywords: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', country: 'text', summary: 'text', description: 'text' });

module.exports = mongoose.model('Destination', destinationSchema);
