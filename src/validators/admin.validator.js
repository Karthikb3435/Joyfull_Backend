const { z } = require('zod');
const { BOOKING_STATUSES } = require('../models/Booking.model');
const { ENQUIRY_STATUSES } = require('../models/Enquiry.model');

const imageAssetSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().optional().default(''),
  alt: z.string().optional().default(''),
});

const destinationBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  category: z.string().trim().max(80).optional().default('Domestic'),
  isDomestic: z.boolean().optional().default(true),
  summary: z.string().trim().max(300).optional().default(''),
  description: z.string().trim().min(10),
  coverImage: imageAssetSchema,
  gallery: z.array(imageAssetSchema).optional().default([]),
  attractions: z.array(z.string().trim()).optional().default([]),
  bestTimeToVisit: z.string().trim().optional().default('October to March'),
  travelInfo: z
    .object({
      currency: z.string().optional().default(''),
      language: z.string().optional().default(''),
      idealDuration: z.string().optional().default('4 - 6 Days'),
      visaInfo: z.string().optional().default(''),
    })
    .optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  seo: z
    .object({
      metaTitle: z.string().optional().default(''),
      metaDescription: z.string().optional().default(''),
      keywords: z.array(z.string()).optional().default([]),
    })
    .optional(),
});

const packageBodySchema = z.object({
  title: z.string().trim().min(3).max(160),
  packageCode: z.string().trim().min(2).max(30).optional(),
  destination: z.string().min(12),
  category: z.enum([
    'Domestic Tours',
    'International Tours',
    'Family Packages',
    'Honeymoon Packages',
    'Adventure Tours',
    'Group Tours',
    'Weekend Getaways',
    'Customized Tours',
    'Religious & Pilgrimage Tours',
  ]),
  summary: z.string().trim().max(320).optional().default(''),
  description: z.string().trim().min(10),
  coverImage: imageAssetSchema,
  gallery: z.array(imageAssetSchema).optional().default([]),
  itineraryPdf: z
    .object({
      url: z.string().optional().default(''),
      publicId: z.string().optional().default(''),
    })
    .optional(),
  durationDays: z.coerce.number().int().min(1),
  durationNights: z.coerce.number().int().min(0),
  price: z.coerce.number().min(0),
  discountedPrice: z.coerce.number().min(0).nullable().optional(),
  pricingType: z.enum(['per_person', 'per_couple', 'per_group']).default('per_person'),
  childPricePercent: z.coerce.number().min(0).max(100).default(70),
  itinerary: z
    .array(
      z.object({
        dayNumber: z.coerce.number().int().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        meals: z.string().optional().default('Breakfast'),
        stay: z.string().optional().default(''),
      })
    )
    .optional()
    .default([]),
  inclusions: z.array(z.string().trim()).optional().default([]),
  exclusions: z.array(z.string().trim()).optional().default([]),
  hotels: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        city: z.string().optional().default(''),
        rating: z.coerce.number().min(1).max(5).default(4),
        roomType: z.string().optional().default('Deluxe Room'),
        nights: z.coerce.number().int().min(1).default(1),
      })
    )
    .optional()
    .default([]),
  transportation: z.string().trim().optional().default(''),
  availableDates: z
    .array(
      z.object({
        date: z.string(),
        totalSlots: z.coerce.number().int().min(1).default(20),
        bookedSlots: z.coerce.number().int().min(0).default(0),
      })
    )
    .optional()
    .default([]),
  capacity: z.coerce.number().int().min(1).default(25),
  importantInfo: z.array(z.string().trim()).optional().default([]),
  cancellationPolicy: z.string().trim().optional(),
  terms: z.string().trim().optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  seo: z
    .object({
      metaTitle: z.string().optional().default(''),
      metaDescription: z.string().optional().default(''),
      keywords: z.array(z.string()).optional().default([]),
    })
    .optional(),
});

const updateBookingStatusSchema = z.object({
  bookingStatus: z.enum(BOOKING_STATUSES),
  note: z.string().trim().max(500).optional().default(''),
});

const recordOfflinePaymentSchema = z.object({
  amount: z.coerce.number().positive(),
  method: z.string().trim().min(2).max(40).default('bank_transfer'),
  offlineReference: z.string().trim().min(2).max(100),
  notes: z.string().trim().max(400).optional().default(''),
});

const recordRefundSchema = z.object({
  refundAmount: z.coerce.number().positive(),
  refundReference: z.string().trim().min(2).max(100),
  reason: z.string().trim().max(500).optional().default(''),
});

const updateEnquirySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  note: z.string().trim().min(1).max(1000).optional(),
});

const couponBodySchema = z.object({
  code: z.string().trim().min(3).max(30).toUpperCase(),
  description: z.string().trim().optional().default(''),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.coerce.number().positive(),
  minimumBookingAmount: z.coerce.number().min(0).default(0),
  maximumDiscount: z.coerce.number().min(0).nullable().optional(),
  startDate: z.string(),
  expiryDate: z.string(),
  usageLimit: z.coerce.number().int().min(1).default(100),
  isActive: z.boolean().optional().default(true),
});

module.exports = {
  destinationBodySchema,
  packageBodySchema,
  updateBookingStatusSchema,
  recordOfflinePaymentSchema,
  recordRefundSchema,
  updateEnquirySchema,
  couponBodySchema,
};
