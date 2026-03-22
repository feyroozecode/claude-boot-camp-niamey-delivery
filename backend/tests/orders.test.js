require('dotenv').config({ path: '.env.test' });
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../src/models/User');
const Order = require('../src/models/Order');

require('./setup');

const makeToken = (userId, role = 'client') =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1d' });

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

let clientToken, clientId;

beforeEach(async () => {
  const client = await User.create({ phone: '+22796000010', name: 'Client Test', role: 'client', status: 'active' });
  clientId = client._id;
  clientToken = makeToken(clientId, 'client');
});

describe('Districts', () => {
  it('retourne la liste des quartiers', async () => {
    const res = await request(app).get('/api/districts');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('calcule le prix correctement', async () => {
    const res = await request(app).get('/api/districts/price?from=Plateau&to=Terminus');
    expect(res.status).toBe(200);
    // 500 + 250 * 2.5 = 1125
    expect(res.body.data.price).toBe(1125);
    expect(res.body.data.distance).toBe(2.5);
  });

  it('rejette si from === to', async () => {
    const res = await request(app).get('/api/districts/price?from=Plateau&to=Plateau');
    expect(res.status).toBe(400);
  });
});

describe('Orders — création', () => {
  it('crée une commande valide', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(clientToken))
      .send({
        description: 'Livraison Starlink',
        fromDistrict: 'Plateau',
        toDistrict: 'Terminus',
        recipientPhone: '+22796111111',
        timeSlot: '10h-12h',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.price).toBe(1125);
    expect(res.body.data.confirmationCode).toHaveLength(4);
    expect(res.body.data.status).toBe('pending');
  });

  it('rejette si quartiers identiques', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(clientToken))
      .send({
        description: 'Test',
        fromDistrict: 'Plateau',
        toDistrict: 'Plateau',
        recipientPhone: '+22796111111',
        timeSlot: '8h-10h',
      });
    expect(res.status).toBe(400);
  });

  it('rejette si champs obligatoires manquants', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(clientToken))
      .send({ description: 'Test' });
    expect(res.status).toBe(400);
  });

  it('rejette sans token', async () => {
    const res = await request(app).post('/api/orders').send({ description: 'Test' });
    expect(res.status).toBe(401);
  });
});

describe('Orders — annulation', () => {
  let orderId;

  beforeEach(async () => {
    const order = await Order.create({
      clientId,
      description: 'Test',
      fromDistrict: 'Plateau',
      toDistrict: 'Terminus',
      recipientPhone: '+22796111111',
      timeSlot: '8h-10h',
      price: 1125,
      distance: 2.5,
      confirmationCode: '1234',
      statusTimeline: [{ status: 'pending' }],
    });
    orderId = order._id;
  });

  it('permet l\'annulation depuis pending', async () => {
    const res = await request(app)
      .delete(`/api/orders/${orderId}`)
      .set(authHeader(clientToken));
    expect(res.status).toBe(200);
  });

  it('bloque l\'annulation depuis picked', async () => {
    await Order.findByIdAndUpdate(orderId, { status: 'picked' });
    const res = await request(app)
      .delete(`/api/orders/${orderId}`)
      .set(authHeader(clientToken));
    expect(res.status).toBe(400);
  });
});

describe('Orders — confirmation livraison', () => {
  let orderId, driverToken, driverId;

  beforeEach(async () => {
    const driver = await User.create({
      phone: '+22796000020', name: 'Driver Test',
      role: 'livreur', status: 'active', isAvailable: true, district: 'Plateau',
    });
    driverId = driver._id;
    driverToken = makeToken(driverId, 'livreur');

    const order = await Order.create({
      clientId,
      driverId,
      description: 'Test',
      fromDistrict: 'Plateau',
      toDistrict: 'Terminus',
      recipientPhone: '+22796111111',
      timeSlot: '8h-10h',
      price: 1125,
      distance: 2.5,
      confirmationCode: '5678',
      status: 'picked',
      statusTimeline: [{ status: 'picked' }],
    });
    orderId = order._id;
  });

  it('confirme avec le bon code', async () => {
    const res = await request(app)
      .post(`/api/orders/${orderId}/confirm`)
      .set(authHeader(driverToken))
      .send({ code: '5678' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('delivered');
  });

  it('rejette un mauvais code', async () => {
    const res = await request(app)
      .post(`/api/orders/${orderId}/confirm`)
      .set(authHeader(driverToken))
      .send({ code: '0000' });
    expect(res.status).toBe(400);
  });
});
