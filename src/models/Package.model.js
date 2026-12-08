const mongoose = require('mongoose');

const imageAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
    alt: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const itineraryDaySchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    meals: { type: String, trim: true, default: 'Breakfast' },
    stay: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const hotelDetailSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, trim: true, default: '' },
    rating: { type: Number, min: 1, max: 5, default: 4 },
    roomType: { type: String, trim: true, default: 'Deluxe Room' },
    nights: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const availableDateSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    totalSlots: { type: Number, required: true, min: 1, default: 20 },
    bookedSlots: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: true }
);

const packageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    packageCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination is required'],
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Package category is required'],
      enum: [
        'Domestic Tours',
        'International Tours',
        'Family Packages',
        'Honeymoon Packages',
        'Adventure Tours',
        'Group Tours',
        'Weekend Getaways',
        'Customized Tours',
        'Religious & Pilgrimage Tours',
      ],
      index: true,
    },
    summary: {
      type: String,
      trim: true,
      default: '',
      maxlength: 320,
    },
    description: {
      type: String,
      required: [true, 'Package description is required'],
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
    itineraryPdf: {
      url: { type: String, trim: true, default: '' },
      publicId: { type: String, trim: true, default: '' },
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
      index: true,
    },
    durationNights: {
      type: Number,
      required: true,
      min: 0,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    discountedPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    pricingType: {
      type: String,
      enum: ['per_person', 'per_couple', 'per_group'],
      default: 'per_person',
    },
    childPricePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 70,
    },
    itinerary: {
      type: [itineraryDaySchema],
      default: [],
    },
    inclusions: {
      type: [String],
      default: [],
    },
    exclusions: {
      type: [String],
      default: [],
    },
    hotels: {
      type: [hotelDetailSchema],
      default: [],
    },
    transportation: {
      type: String,
      trim: true,
      default: 'Private AC transfers & sightseeing as per itinerary',
    },
    availableDates: {
      type: [availableDateSchema],
      default: [],
    },
    capacity: {
      type: Number,
      min: 1,
      default: 25,
    },
    importantInfo: {
      type: [String],
      default: [],
    },
    cancellationPolicy: {
      type: String,
      trim: true,
      default:
        'Free cancellation up to 15 days before departure. 50% fee between 7-14 days. Non-refundable within 7 days of travel.',
    },
    terms: {
      type: String,
      trim: true,
      default:
        'Standard check-in/check-out hotel policies apply. Airfare and visa charges (if applicable) are subject to prevailing rates at booking confirmation.',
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
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '' },
      metaDescription: { type: String, trim: true, default: '' },
      keywords: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

packageSchema.virtual('effectivePrice').get(function effectivePrice() {
  if (this.discountedPrice !== null && this.discountedPrice !== undefined && this.discountedPrice < this.price) {
    return this.discountedPrice;
  }
  return this.price;
});

packageSchema.index({ title: 'text', summary: 'text', description: 'text', packageCode: 'text' });
packageSchema.index({ category: 1, isActive: 1, isArchived: 1, price: 1 });

module.exports = mongoose.model('Package', packageSchema);
