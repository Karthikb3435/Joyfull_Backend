const { z } = require('zod');

const createBookingSchema = z.object({
  packageId: z.string().min(12, 'Valid packageId is required'),
  bookingType: z.enum(['online', 'enquiry']).default('online'),
  travelDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid travel date is required'),
  travellers: z.object({
    adults: z.coerce.number().int().min(1).max(50),
    children: z.coerce.number().int().min(0).max(50).default(0),
    infants: z.coerce.number().int().min(0).max(20).default(0),
  }),
  customerDetails: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(7).max(25),
    address: z.string().trim().max(400).optional().default(''),
  }),
  specialRequirements: z.string().trim().max(1000).optional().default(''),
  couponCode: z.string().trim().max(30).optional().default(''),
  paymentMethod: z.enum(['razorpay', 'offline', 'enquiry']).default('razorpay'),
});

const bookingQuoteSchema = z.object({
  packageId: z.string().min(12),
  adults: z.coerce.number().int().min(1).max(50),
  children: z.coerce.number().int().min(0).max(50).default(0),
  couponCode: z.string().trim().max(30).optional().default(''),
});

const cancelBookingSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a brief cancellation reason').max(500),
});

const createPaymentOrderSchema = z.object({
  bookingId: z.string().min(12),
  idempotencyKey: z.string().trim().max(120).optional(),
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

module.exports = {
  createBookingSchema,
  bookingQuoteSchema,
  cancelBookingSchema,
  createPaymentOrderSchema,
  verifyPaymentSchema,
};
