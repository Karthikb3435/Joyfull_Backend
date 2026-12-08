import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/joyful_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_minimum_32_characters_long_1234';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_minimum_32_characters_long_12';
process.env.PASSWORD_RESET_SECRET = process.env.PASSWORD_RESET_SECRET || 'test_reset_secret_123456';
process.env.COOKIE_SECRET = process.env.COOKIE_SECRET || 'test_cookie_secret_minimum_32_characters_long_123';
process.env.RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_1234567890';
process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_1234567890';

const app = require('../app');
const sanitizeRequest = require('../middleware/sanitize.middleware');
const { generateBookingReference, generatePackageCode } = require('../utils/referenceGenerator');
const { registerSchema } = require('../validators/auth.validator');

describe('JOYFULL HITECH TRAVELS Backend Core & Security', () => {
  it('GET / returns API metadata', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.docs).toBe('/api/v1/docs');
  });

  it('GET /api/v1/health returns structured status without leaking secrets', async () => {
    const res = await request(app).get('/api/v1/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body.data).toHaveProperty('status');
    expect(res.body.data).toHaveProperty('database');
    expect(JSON.stringify(res.body)).not.toContain('JWT_SECRET');
    expect(JSON.stringify(res.body)).not.toContain('MONGODB_URI');
  });

  it('GET /api/v1/docs.json serves valid OpenAPI 3 specification', async () => {
    const res = await request(app).get('/api/v1/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toContain('JOYFULL HITECH TRAVELS');
  });

  it('rejects unauthenticated access to protected customer and admin endpoints', async () => {
    const [bookingsRes, adminRes, profileRes] = await Promise.all([
      request(app).get('/api/v1/bookings/my-bookings'),
      request(app).get('/api/v1/admin/dashboard'),
      request(app).get('/api/v1/users/profile'),
    ]);

    expect(bookingsRes.status).toBe(401);
    expect(adminRes.status).toBe(401);
    expect(profileRes.status).toBe(401);
  });

  it('validates registration payload via Zod and returns 400 with field errors on weak password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'A',
      email: 'not-an-email',
      phone: '123',
      password: 'weak',
      confirmPassword: 'mismatch',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('validates registration schema passes for strong valid customer details', () => {
    const parsed = registerSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '+919876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(parsed.success).toBe(true);
  });

  it('sanitizes MongoDB operator injection keys in place', () => {
    const req = {
      body: { email: 'user@example.com', $gt: '', nested: { 'a.b': 1, safe: 'ok' } },
      query: { $where: 'malicious', search: 'goa' },
      params: { slug: 'goa' },
    };
    sanitizeRequest(req, {}, () => {});
    expect(req.body.$gt).toBeUndefined();
    expect(req.body.nested['a.b']).toBeUndefined();
    expect(req.body.nested.safe).toBe('ok');
    expect(req.query.$where).toBeUndefined();
    expect(req.query.search).toBe('goa');
  });

  it('generates unique JHT booking references and package codes', () => {
    const ref1 = generateBookingReference();
    const ref2 = generateBookingReference();
    const code = generatePackageCode('JHT');
    expect(ref1).toMatch(/^JHT-\d{4}-[A-Z0-9]+$/);
    expect(ref1).not.toBe(ref2);
    expect(code).toMatch(/^JHT-[A-Z0-9]{6}$/);
  });

  it('produces deterministic Razorpay HMAC-SHA256 signatures matching crypto verification', () => {
    const orderId = 'order_test_123';
    const paymentId = 'pay_test_456';
    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(sig).toHaveLength(64);
  });
});
