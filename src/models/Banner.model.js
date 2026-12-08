const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
      maxlength: 140,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    destinationTag: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      url: { type: String, required: true, trim: true },
      publicId: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: '' },
    },
    ctaText: {
      type: String,
      trim: true,
      default: 'Explore Tour Packages',
    },
    ctaLink: {
      type: String,
      trim: true,
      default: '/packages',
    },
    placement: {
      type: String,
      enum: ['hero', 'offer'],
      default: 'hero',
      index: true,
    },
    badgeText: {
      type: String,
      trim: true,
      default: '',
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Banner', bannerSchema);
