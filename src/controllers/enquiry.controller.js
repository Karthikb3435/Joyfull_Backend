const Enquiry = require('../models/Enquiry.model');
const Newsletter = require('../models/Newsletter.model');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const emailService = require('../services/email.service');

exports.createEnquiry = asyncHandler(async (req, res) => {
  const payload = {
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    package: req.body.packageId || null,
    destinationName: req.body.destinationName || '',
    travelType: req.body.travelType || '',
    travellers: req.body.travellers || null,
    preferredDate: req.body.preferredDate ? new Date(req.body.preferredDate) : null,
    source: req.body.source || 'contact_us',
    subject: req.body.subject || 'General Travel Enquiry',
    message: req.body.message,
  };

  const enquiry = await Enquiry.create(payload);
  await emailService.sendEnquiryConfirmationEmail(enquiry);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you! Your travel enquiry has been received. Our team will reach out shortly.',
    data: enquiry,
  });
});

exports.subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const subscriber = await Newsletter.findOneAndUpdate(
    { email },
    { email, isSubscribed: true, unsubscribedAt: null },
    { upsert: true, new: true }
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscribed to travel updates and special offers!',
    data: subscriber,
  });
});
