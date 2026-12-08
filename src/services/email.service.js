const env = require('../config/env');
const logger = require('../config/logger');
const { transporter, isSmtpConfigured } = require('../config/mailer');
const templates = require('../templates/emailTemplates');

async function sendEmail({ to, subject, html }) {
  if (!to) return { sent: false, reason: 'missing_recipient' };

  if (!isSmtpConfigured || !transporter) {
    logger.info('[EMAIL_DRY_RUN] SMTP not configured', { to, subject });
    return { sent: false, dryRun: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_FROM_ADDRESS}>`,
      to,
      subject,
      html,
    });
    logger.info('Email sent', { to, subject, messageId: info.messageId });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    logger.error('Failed to send email', { to, subject, error: err.message });
    return { sent: false, error: err.message };
  }
}

async function sendWelcomeEmail(user) {
  return sendEmail({
    to: user.email,
    subject: `Welcome to ${env.APP_NAME}`,
    html: templates.welcomeTemplate({ fullName: user.fullName }),
  });
}

async function sendPasswordResetEmail(user, resetUrl) {
  return sendEmail({
    to: user.email,
    subject: `Reset your password — ${env.APP_NAME}`,
    html: templates.passwordResetTemplate({ fullName: user.fullName, resetUrl }),
  });
}

async function sendBookingCreatedEmail(booking) {
  const customerRes = await sendEmail({
    to: booking.customerDetails.email,
    subject: `Booking Request ${booking.bookingReference} — ${env.APP_NAME}`,
    html: templates.bookingCreatedTemplate({ booking }),
  });

  if (env.EMAIL_FROM_ADDRESS) {
    await sendEmail({
      to: env.EMAIL_FROM_ADDRESS,
      subject: `[Admin Alert] New Booking ${booking.bookingReference}`,
      html: templates.adminAlertTemplate({
        subject: `New Booking: ${booking.bookingReference}`,
        detailsHtml: `<p>Customer: <strong>${booking.customerDetails.fullName}</strong> (${booking.customerDetails.phone})</p>
          <p>Package: ${booking.priceSnapshot.packageTitle}</p>
          <p>Total: INR ${Number(booking.totalAmount).toLocaleString('en-IN')}</p>
          <p>Method: ${booking.paymentMethod} | Status: ${booking.bookingStatus}</p>`,
      }),
    });
  }

  return customerRes;
}

async function sendBookingConfirmedEmail(booking) {
  return sendEmail({
    to: booking.customerDetails.email,
    subject: `Booking Confirmed: ${booking.bookingReference} — ${env.APP_NAME}`,
    html: templates.bookingConfirmedTemplate({ booking }),
  });
}

async function sendPaymentConfirmedEmail(booking, payment) {
  return sendEmail({
    to: booking.customerDetails.email,
    subject: `Payment Receipt for ${booking.bookingReference} — ${env.APP_NAME}`,
    html: templates.paymentConfirmedTemplate({ booking, payment }),
  });
}

async function sendBookingStatusEmail(booking, message) {
  return sendEmail({
    to: booking.customerDetails.email,
    subject: `Booking Update (${booking.bookingStatus}): ${booking.bookingReference}`,
    html: templates.bookingCancellationTemplate({ booking, message }),
  });
}

async function sendEnquiryConfirmationEmail(enquiry) {
  await sendEmail({
    to: enquiry.email,
    subject: `Enquiry Received — ${env.APP_NAME}`,
    html: templates.enquiryReceivedTemplate({ enquiry }),
  });

  if (env.EMAIL_FROM_ADDRESS) {
    await sendEmail({
      to: env.EMAIL_FROM_ADDRESS,
      subject: `[Admin Alert] New Travel Enquiry from ${enquiry.name}`,
      html: templates.adminAlertTemplate({
        subject: `New Enquiry (${enquiry.source})`,
        detailsHtml: `<p><strong>Name:</strong> ${enquiry.name}</p>
          <p><strong>Phone:</strong> ${enquiry.phone}</p>
          <p><strong>Email:</strong> ${enquiry.email}</p>
          <p><strong>Subject:</strong> ${enquiry.subject}</p>
          <p><strong>Message:</strong> ${enquiry.message}</p>`,
      }),
    });
  }
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendBookingCreatedEmail,
  sendBookingConfirmedEmail,
  sendPaymentConfirmedEmail,
  sendBookingStatusEmail,
  sendEnquiryConfirmationEmail,
};
