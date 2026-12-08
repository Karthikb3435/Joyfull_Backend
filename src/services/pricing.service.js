const Coupon = require('../models/Coupon.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');
const AppError = require('../utils/AppError');

async function validateCouponCode(code, subtotal) {
  if (!code || !String(code).trim()) {
    return { coupon: null, discountAmount: 0 };
  }
  const normalized = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });
  if (!coupon) {
    throw new AppError('Invalid or inactive coupon code.', 400, 'INVALID_COUPON');
  }

  const now = new Date();
  if (now < coupon.startDate || now > coupon.expiryDate) {
    throw new AppError('This coupon has expired or is not active yet.', 400, 'COUPON_EXPIRED');
  }
  if (coupon.usageCount >= coupon.usageLimit) {
    throw new AppError('Coupon usage limit has been reached.', 400, 'COUPON_LIMIT_REACHED');
  }
  if (subtotal < coupon.minimumBookingAmount) {
    throw new AppError(
      `Minimum booking amount of INR ${coupon.minimumBookingAmount} is required for this coupon.`,
      400,
      'COUPON_MIN_AMOUNT'
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maximumDiscount && discountAmount > coupon.maximumDiscount) {
      discountAmount = coupon.maximumDiscount;
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  discountAmount = Math.min(discountAmount, subtotal);
  return { coupon, discountAmount };
}

async function calculateBookingPricing({ pkg, adults, children = 0, couponCode = '' }) {
  const settings = await WebsiteSettings.findOne({ singletonKey: 'primary' }).lean();
  const taxRatePercent = settings?.taxRatePercent ?? 5;

  const basePrice = Number(pkg.price);
  const effectiveUnitPrice =
    pkg.discountedPrice !== null && pkg.discountedPrice !== undefined && pkg.discountedPrice < pkg.price
      ? Number(pkg.discountedPrice)
      : basePrice;

  const childUnitPrice = Math.round((effectiveUnitPrice * (pkg.childPricePercent ?? 70)) / 100);

  let subtotal = 0;
  if (pkg.pricingType === 'per_group' || pkg.pricingType === 'per_couple') {
    subtotal = effectiveUnitPrice;
  } else {
    subtotal = adults * effectiveUnitPrice + children * childUnitPrice;
  }

  const { coupon, discountAmount } = await validateCouponCode(couponCode, subtotal);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxes = Math.round((taxableAmount * taxRatePercent) / 100);
  const totalAmount = taxableAmount + taxes;

  return {
    coupon,
    priceSnapshot: {
      packageTitle: pkg.title,
      packageCode: pkg.packageCode,
      durationDays: pkg.durationDays,
      durationNights: pkg.durationNights,
      pricingType: pkg.pricingType,
      basePrice,
      effectiveUnitPrice,
      childUnitPrice,
      taxRatePercent,
    },
    subtotal,
    discount: discountAmount,
    taxes,
    totalAmount,
  };
}

module.exports = { calculateBookingPricing, validateCouponCode };
