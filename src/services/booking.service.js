const Package = require('../models/Package.model');
const Booking = require('../models/Booking.model');
const Coupon = require('../models/Coupon.model');
const AppError = require('../utils/AppError');
const { generateBookingReference } = require('../utils/referenceGenerator');
const { calculateBookingPricing } = require('./pricing.service');
const emailService = require('./email.service');

function findMatchingDateSlot(pkg, travelDate) {
  if (!pkg.availableDates || pkg.availableDates.length === 0) return null;
  const targetDay = new Date(travelDate).toISOString().slice(0, 10);
  return pkg.availableDates.find((slot) => new Date(slot.date).toISOString().slice(0, 10) === targetDay) || null;
}

async function createBooking({ user, payload }) {
  const pkg = await Package.findOne({ _id: payload.packageId, isActive: true, isArchived: false });
  if (!pkg) {
    throw new AppError('Selected holiday package is unavailable.', 404, 'PACKAGE_NOT_FOUND');
  }

  const totalTravellers = Number(payload.travellers.adults) + Number(payload.travellers.children || 0);
  if (totalTravellers > pkg.capacity) {
    throw new AppError(`Maximum capacity per booking for this package is ${pkg.capacity} travellers.`, 400, 'CAPACITY_EXCEEDED');
  }

  const slot = findMatchingDateSlot(pkg, payload.travelDate);
  if (pkg.availableDates.length > 0 && payload.bookingType === 'online') {
    if (!slot) {
      throw new AppError('Selected travel date is not available for instant booking. Try submitting an enquiry.', 400, 'DATE_UNAVAILABLE');
    }
    const remaining = slot.totalSlots - slot.bookedSlots;
    if (remaining < totalTravellers) {
      throw new AppError(`Only ${remaining} slot(s) remaining for the selected departure date.`, 400, 'INSUFFICIENT_SLOTS');
    }
  }

  const pricing = await calculateBookingPricing({
    pkg,
    adults: payload.travellers.adults,
    children: payload.travellers.children || 0,
    couponCode: payload.couponCode,
  });

  // Atomically reserve slots when slot inventory is tracked
  if (slot) {
    const slotReserveResult = await Package.updateOne(
      {
        _id: pkg._id,
        'availableDates._id': slot._id,
        $expr: {
          $lte: [
            { $add: ['$availableDates.$.bookedSlots', totalTravellers] },
            '$availableDates.$.totalSlots',
          ],
        },
      },
      { $inc: { 'availableDates.$.bookedSlots': totalTravellers } }
    );

    if (slotReserveResult.modifiedCount === 0) {
      const updated = await Package.findOneAndUpdate(
        { _id: pkg._id, availableDates: { $elemMatch: { _id: slot._id, bookedSlots: { $lte: slot.totalSlots - totalTravellers } } } },
        { $inc: { 'availableDates.$.bookedSlots': totalTravellers } }
      );
      if (!updated) {
        throw new AppError('Selected departure slots were just booked. Please choose another date.', 409, 'OVERBOOKING_PREVENTED');
      }
    }
  }

  if (pricing.coupon) {
    await Coupon.updateOne(
      { _id: pricing.coupon._id, $expr: { $lt: ['$usageCount', '$usageLimit'] } },
      { $inc: { usageCount: 1 } }
    );
  }

  const isEnquiry = payload.bookingType === 'enquiry' || payload.paymentMethod === 'enquiry';
  const initialBookingStatus = isEnquiry
    ? 'Enquiry Received'
    : payload.paymentMethod === 'offline'
      ? 'Pending'
      : 'Awaiting Payment';

  const booking = await Booking.create({
    bookingReference: generateBookingReference(),
    user: user._id,
    package: pkg._id,
    bookingType: isEnquiry ? 'enquiry' : 'online',
    travelDate: new Date(payload.travelDate),
    travellers: payload.travellers,
    customerDetails: payload.customerDetails,
    specialRequirements: payload.specialRequirements || '',
    couponCode: pricing.coupon ? pricing.coupon.code : '',
    priceSnapshot: pricing.priceSnapshot,
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    taxes: pricing.taxes,
    totalAmount: pricing.totalAmount,
    paymentMethod: isEnquiry ? 'enquiry' : payload.paymentMethod,
    paymentStatus: isEnquiry ? 'Unpaid' : 'Pending',
    bookingStatus: initialBookingStatus,
    statusHistory: [
      {
        status: initialBookingStatus,
        note: isEnquiry ? 'Enquiry-based booking submitted' : 'Booking created',
        updatedBy: user._id,
      },
    ],
  });

  await emailService.sendBookingCreatedEmail(booking);

  return booking;
}

async function requestCancellation({ bookingId, user, reason }) {
  const booking = await Booking.findOne({ _id: bookingId, user: user._id });
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  if (['Cancelled', 'Refunded', 'Completed', 'Cancellation Requested'].includes(booking.bookingStatus)) {
    throw new AppError(`Cannot request cancellation when status is ${booking.bookingStatus}.`, 400, 'INVALID_STATUS');
  }

  booking.bookingStatus = 'Cancellation Requested';
  booking.cancellationDetails.requestedAt = new Date();
  booking.cancellationDetails.reason = reason || 'Customer requested cancellation';
  booking.statusHistory.push({
    status: 'Cancellation Requested',
    note: booking.cancellationDetails.reason,
    updatedBy: user._id,
  });

  await booking.save();
  await emailService.sendBookingStatusEmail(
    booking,
    'Your cancellation request has been submitted and is currently under review by our team.'
  );

  return booking;
}

module.exports = { createBooking, requestCancellation };
