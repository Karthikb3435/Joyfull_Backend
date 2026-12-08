const env = require('../config/env');

function wrapEmailLayout(title, bodyHtml) {
  return `
  <!DOCTYPE html>
  <html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
  <body style="margin:0;padding:0;background:#111111;color:#f5f2eb;font-family:Arial,Helvetica,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#111111;padding:28px 16px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#1a1a1a;border:1px solid #8a6d3b;border-radius:10px;overflow:hidden;">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid #3a3020;background:#151515;text-align:center;">
                <div style="font-size:11px;letter-spacing:3px;color:#d4af37;text-transform:uppercase;">DREAM - PLAN - TRAVEL</div>
                <h1 style="margin:8px 0 0;font-size:20px;letter-spacing:1px;color:#f5f2eb;">${env.APP_NAME}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h2 style="margin:0 0 14px;font-size:18px;color:#e5c158;">${title}</h2>
                <div style="font-size:14px;line-height:1.6;color:#d6d2c9;">${bodyHtml}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;border-top:1px solid #3a3020;background:#151515;font-size:12px;color:#a8a298;text-align:center;">
                <div>${env.APP_NAME} &bull; Phone: +91 ${env.WHATSAPP_BUSINESS_NUMBER.replace(/^91/, '')} &bull; Email: ${env.EMAIL_FROM_ADDRESS}</div>
                <div style="margin-top:6px;">&copy; ${new Date().getFullYear()} ${env.APP_NAME}. All rights reserved.</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

function welcomeTemplate({ fullName }) {
  return wrapEmailLayout(
    'Welcome to JOYFULL HITECH TRAVELS',
    `<p>Dear <strong>${fullName}</strong>,</p>
     <p>Thank you for creating your account with <strong>${env.APP_NAME}</strong>. You can now explore curated domestic &amp; international holiday packages, submit bookings, and track your reservations in one place.</p>
     <p style="margin-top:18px;"><a href="${env.FRONTEND_URL}/packages" style="display:inline-block;padding:10px 20px;background:#d4af37;color:#111111;text-decoration:none;border-radius:999px;font-weight:bold;">Explore Holiday Packages</a></p>`
  );
}

function passwordResetTemplate({ fullName, resetUrl }) {
  return wrapEmailLayout(
    'Reset Your Password',
    `<p>Hello <strong>${fullName}</strong>,</p>
     <p>We received a request to reset the password for your account. This secure link expires in 15 minutes:</p>
     <p style="margin:18px 0;"><a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#d4af37;color:#111111;text-decoration:none;border-radius:999px;font-weight:bold;">Reset Password</a></p>
     <p style="font-size:12px;color:#a8a298;">If you did not request a password reset, you can safely ignore this email.</p>`
  );
}

function bookingSummaryTable(booking) {
  const travelDate = new Date(booking.travelDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return `
    <table width="100%" cellpadding="8" cellspacing="0" style="margin:16px 0;border:1px solid #3a3020;border-radius:6px;background:#141414;font-size:13px;">
      <tr><td style="color:#a8a298;">Booking Reference</td><td align="right" style="color:#e5c158;font-weight:bold;">${booking.bookingReference}</td></tr>
      <tr><td style="color:#a8a298;">Package</td><td align="right">${booking.priceSnapshot.packageTitle}</td></tr>
      <tr><td style="color:#a8a298;">Travel Date</td><td align="right">${travelDate}</td></tr>
      <tr><td style="color:#a8a298;">Travellers</td><td align="right">${booking.travellers.adults} Adult(s), ${booking.travellers.children} Child(ren)</td></tr>
      <tr><td style="color:#a8a298;">Booking Status</td><td align="right">${booking.bookingStatus}</td></tr>
      <tr><td style="color:#a8a298;">Payment Status</td><td align="right">${booking.paymentStatus}</td></tr>
      <tr><td style="color:#a8a298;border-top:1px solid #3a3020;">Total Amount</td><td align="right" style="border-top:1px solid #3a3020;color:#e5c158;font-weight:bold;">INR ${Number(booking.totalAmount).toLocaleString('en-IN')}</td></tr>
    </table>`;
}

function bookingCreatedTemplate({ booking }) {
  return wrapEmailLayout(
    'Booking Request Received',
    `<p>Dear <strong>${booking.customerDetails.fullName}</strong>,</p>
     <p>We have received your booking request. Here are your reservation details:</p>
     ${bookingSummaryTable(booking)}
     <p><a href="${env.FRONTEND_URL}/dashboard/bookings" style="display:inline-block;padding:10px 20px;background:#d4af37;color:#111111;text-decoration:none;border-radius:999px;font-weight:bold;">View Booking in Dashboard</a></p>`
  );
}

function bookingConfirmedTemplate({ booking }) {
  return wrapEmailLayout(
    'Booking Confirmed!',
    `<p>Dear <strong>${booking.customerDetails.fullName}</strong>,</p>
     <p>Great news! Your travel reservation with <strong>${env.APP_NAME}</strong> is confirmed.</p>
     ${bookingSummaryTable(booking)}
     <p>You can download your confirmation voucher anytime from your customer dashboard.</p>`
  );
}

function paymentConfirmedTemplate({ booking, payment }) {
  return wrapEmailLayout(
    'Payment Confirmation Receipt',
    `<p>Dear <strong>${booking.customerDetails.fullName}</strong>,</p>
     <p>We have received your payment of <strong>INR ${Number(payment.amount).toLocaleString('en-IN')}</strong>.</p>
     <p><strong>Transaction ID:</strong> ${payment.providerPaymentId || payment.offlineReference || payment._id}</p>
     ${bookingSummaryTable(booking)}`
  );
}

function bookingCancellationTemplate({ booking, message }) {
  return wrapEmailLayout(
    `Booking Update — ${booking.bookingStatus}`,
    `<p>Dear <strong>${booking.customerDetails.fullName}</strong>,</p>
     <p>${message}</p>
     ${bookingSummaryTable(booking)}`
  );
}

function enquiryReceivedTemplate({ enquiry }) {
  return wrapEmailLayout(
    'We Received Your Travel Enquiry',
    `<p>Dear <strong>${enquiry.name}</strong>,</p>
     <p>Thank you for reaching out to <strong>${env.APP_NAME}</strong> regarding <strong>${enquiry.subject || enquiry.destinationName || 'your trip'}</strong>.</p>
     <p>Our travel specialist will contact you shortly on <strong>${enquiry.phone}</strong> or <strong>${enquiry.email}</strong>.</p>`
  );
}

function adminAlertTemplate({ subject, detailsHtml }) {
  return wrapEmailLayout(subject, detailsHtml);
}

module.exports = {
  welcomeTemplate,
  passwordResetTemplate,
  bookingCreatedTemplate,
  bookingConfirmedTemplate,
  paymentConfirmedTemplate,
  bookingCancellationTemplate,
  enquiryReceivedTemplate,
  adminAlertTemplate,
};
