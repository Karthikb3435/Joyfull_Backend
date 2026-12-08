const winston = require('winston');
const env = require('./env');

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'confirmPassword',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'razorpay_signature',
  'apiSecret',
  'smtpPassword',
]);

function redactObject(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(redactObject);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SENSITIVE_KEYS.has(k) ? '[REDACTED]' : redactObject(v);
  }
  return out;
}

const redactFormat = winston.format((info) => {
  if (info.meta) info.meta = redactObject(info.meta);
  return info;
});

const logger = winston.createLogger({
  level: env.isTest ? 'error' : env.LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    redactFormat(),
    winston.format.errors({ stack: !env.isProd }),
    env.isProd
      ? winston.format.json()
      : winston.format.printf(({ timestamp, level, message, stack, ...rest }) => {
          const metaStr = Object.keys(rest).length ? ` ${JSON.stringify(redactObject(rest))}` : '';
          return `${timestamp} [${level.toUpperCase()}]: ${stack || message}${metaStr}`;
        })
  ),
  transports: [new winston.transports.Console()],
});

module.exports = logger;
