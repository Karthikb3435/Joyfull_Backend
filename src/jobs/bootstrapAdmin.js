const env = require('../config/env');
const logger = require('../config/logger');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const User = require('../models/User.model');

async function bootstrapAdmin() {
  const name = env.INITIAL_ADMIN_NAME;
  const email = env.INITIAL_ADMIN_EMAIL?.toLowerCase();
  const password = env.INITIAL_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    logger.error('Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD in .env before running bootstrap-admin.');
    process.exit(1);
  }

  if (password.length < 8) {
    logger.error('INITIAL_ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDatabase();

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.isActive = true;
      await existing.save();
      logger.info(`Promoted existing account (${email}) to admin.`);
    } else {
      logger.info(`Admin account (${email}) already exists. Skipping.`);
    }
    await disconnectDatabase();
    return;
  }

  const passwordHash = await User.hashPassword(password);
  await User.create({
    fullName: name,
    email,
    phone: env.WHATSAPP_BUSINESS_NUMBER || '+919676317919',
    passwordHash,
    role: 'admin',
    isActive: true,
    emailVerified: true,
  });

  logger.info(`Initial administrator created for ${email}. Remove INITIAL_ADMIN_PASSWORD from .env after setup.`);
  await disconnectDatabase();
}

bootstrapAdmin().catch((err) => {
  logger.error('Admin bootstrap failed', { message: err.message });
  process.exit(1);
});
