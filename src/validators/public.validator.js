const { z } = require('zod');

const createEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: z.string().trim().min(7, 'Phone number is required').max(25),
  packageId: z.string().optional().nullable(),
  destinationName: z.string().trim().max(120).optional().default(''),
  travelType: z.string().trim().max(60).optional().default(''),
  travellers: z.coerce.number().int().min(1).max(200).optional().nullable(),
  preferredDate: z.string().optional().nullable(),
  source: z
    .enum(['contact_us', 'package_enquiry', 'custom_tour', 'hero_planner', 'whatsapp_click'])
    .optional()
    .default('contact_us'),
  subject: z.string().trim().max(200).optional().default('General Travel Enquiry'),
  message: z.string().trim().min(5, 'Please share a brief message about your travel plan').max(2000),
});

const createReviewSchema = z.object({
  bookingId: z.string().min(12),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(10, 'Review must be at least 10 characters').max(1500),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

module.exports = {
  createEnquirySchema,
  createReviewSchema,
  newsletterSchema,
};
