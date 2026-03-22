require('dotenv').config({ path: '.env.test' });
const request = require('supertest');
const app = require('../server');
const User = require('../src/models/User');

require('./setup');

describe('Auth — send-otp', () => {
  it('accepte un numéro valide', async () => {
    const res = await request(app).post('/api/auth/send-otp').send({ phone: '+22796000001' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('rejette un numéro invalide', async () => {
    const res = await request(app).post('/api/auth/send-otp').send({ phone: '96000001' });
    expect(res.status).toBe(400);
  });

  it('rejette un numéro trop court', async () => {
    const res = await request(app).post('/api/auth/send-otp').send({ phone: '+2279600000' });
    expect(res.status).toBe(400);
  });
});

describe('Auth — verify-otp', () => {
  const phone = '+22796000002';

  beforeEach(async () => {
    await request(app).post('/api/auth/send-otp').send({ phone });
  });

  it('connecte avec le bon code', async () => {
    const user = await User.findOne({ phone });
    const res = await request(app).post('/api/auth/verify-otp').send({ phone, code: user.otpCode, name: 'Test User' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('client');
  });

  it('rejette un code incorrect', async () => {
    const res = await request(app).post('/api/auth/verify-otp').send({ phone, code: '0000' });
    expect(res.status).toBe(400);
  });

  it('bloque après 3 tentatives échouées', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/auth/verify-otp').send({ phone, code: '0000' });
    }
    const res = await request(app).post('/api/auth/send-otp').send({ phone });
    expect(res.status).toBe(429);
  });

  it('rejette un OTP expiré', async () => {
    const user = await User.findOne({ phone });
    user.otpExpiry = new Date(Date.now() - 1000);
    await user.save();
    const res = await request(app).post('/api/auth/verify-otp').send({ phone, code: user.otpCode });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/expiré/);
  });
});
