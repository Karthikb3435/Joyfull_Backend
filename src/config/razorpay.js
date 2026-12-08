const Razorpay = require('razorpay');
const env = require('./env');
const logger = require('./logger');

let razorpayClient = null;

if (env.hasRazorpay) {
  razorpayClient = new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
} else {
  logger.warn('Razorpay credentials not configured; online payment order creation requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
}

module.exports = {
  razorpayClient,
  isRazorpayConfigured: env.hasRazorpay,
  razorpayKeyId: env.RAZORPAY_KEY_ID,
  razorpayKeySecret: env.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
};
