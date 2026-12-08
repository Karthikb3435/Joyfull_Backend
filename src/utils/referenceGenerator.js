const crypto = require('crypto');

function generateBookingReference() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).slice(-3).toUpperCase();
  return `JHT-${year}-${ts}${rand}`;
}

function generatePackageCode(prefix = 'JHT') {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${rand}`;
}

module.exports = { generateBookingReference, generatePackageCode };
