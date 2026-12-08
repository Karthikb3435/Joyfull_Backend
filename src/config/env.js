const dotenv = require('dotenv');
const path = require('path');
const { z } = require('zod');

// Load .env from Joyfull_Backend root unless already provided by process/test runner
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_NAME: z.string().min(1).default('JOYFULL HITECH TRAVELS'),
  BACKEND_URL: z.string().url().default('http://localhost:5000'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  ADMIN_URL: z.string().url().default('http://localhost:5174'),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('7d'),

  PASSWORD_RESET_SECRET: z.string().min(16, 'PASSWORD_RESET_SECRET must be at least 16 characters'),
  PASSWORD_RESET_EXPIRES_IN: z.string().min(1).default('15m'),

  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),

  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM_NAME: z.string().default('JOYFULL HITECH TRAVELS'),
  EMAIL_FROM_ADDRESS: z.string().default('hitechtravelagency@yahoo.com'),

  GOOGLE_MAPS_API_KEY: z.string().optional().default(''),
  WHATSAPP_BUSINESS_NUMBER: z.string().default('919676317919'),

  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET must be at least 32 characters'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),

  INITIAL_ADMIN_NAME: z.string().optional().default(''),
  INITIAL_ADMIN_EMAIL: z.string().optional().default(''),
  INITIAL_ADMIN_PASSWORD: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`\n[FATAL] Environment validation failed:\n${details}\n`);
  process.exit(1);
}

const env = parsed.data;

if (env.NODE_ENV === 'production') {
  const forbiddenPlaceholders = ['REPLACE_WITH', 'USERNAME:PASSWORD'];
  const secretFields = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'PASSWORD_RESET_SECRET', 'COOKIE_SECRET'];
  for (const key of secretFields) {
    if (forbiddenPlaceholders.some((ph) => String(env[key]).includes(ph))) {
      console.error(`[FATAL] Production environment cannot use placeholder value for ${key}`);
      process.exit(1);
    }
  }
}

module.exports = {
  ...env,
  isProd: env.NODE_ENV === 'production',
  isDev: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',
  hasCloudinary: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
  hasRazorpay: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
  hasSmtp: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD),
  allowedOrigins: [env.FRONTEND_URL, env.ADMIN_URL].filter(Boolean),
};
