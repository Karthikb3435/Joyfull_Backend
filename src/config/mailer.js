const nodemailer = require('nodemailer');
const env = require('./env');
const logger = require('./logger');

let transporter = null;

if (env.hasSmtp) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
  });
} else {
  logger.warn('SMTP credentials not configured; outgoing emails will be logged cleanly without sending.');
}

module.exports = {
  transporter,
  isSmtpConfigured: env.hasSmtp,
};
