const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  // Seed config
  const Config = require('../src/models/Config');
  await Config.insertMany([
    { key: 'baseFee', value: 500 },
    { key: 'perKmFee', value: 250 },
    { key: 'commission', value: 0.15 },
    { key: 'otpMaxAttempts', value: 3 },
    { key: 'otpExpiryMinutes', value: 5 },
    { key: 'otpBlockMinutes', value: 15 },
    { key: 'mobileMoneyNumber', value: '+22790000000' },
    { key: 'matchingMaxAttempts', value: 3 },
    { key: 'matchingTimeoutSeconds', value: 1 }, // 1s pour les tests
  ]);

  // Seed 2 districts de test
  const District = require('../src/models/District');
  await District.insertMany([
    {
      name: 'Plateau',
      adjacentDistricts: ['Terminus'],
      distanceMatrix: new Map([['Terminus', 2.5], ['Kalley', 1.8]]),
    },
    {
      name: 'Terminus',
      adjacentDistricts: ['Plateau'],
      distanceMatrix: new Map([['Plateau', 2.5], ['Kalley', 3.0]]),
    },
  ]);
});

afterEach(async () => {
  const collections = ['users', 'orders', 'payments', 'ratings'];
  for (const col of collections) {
    await mongoose.connection.collection(col).deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
