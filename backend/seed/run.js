require('dotenv').config();
const mongoose = require('mongoose');
const District = require('../src/models/District');
const Config = require('../src/models/Config');
const User = require('../src/models/User');
const districts = require('./districts');

const configs = [
  { key: 'baseFee', value: 500 },
  { key: 'perKmFee', value: 250 },
  { key: 'commission', value: 0.15 },
  { key: 'mobileMoneyNumber', value: process.env.MOBILE_MONEY_NUMBER || '+22790000000' },
  { key: 'otpExpiryMinutes', value: 5 },
  { key: 'otpMaxAttempts', value: 3 },
  { key: 'otpBlockMinutes', value: 15 },
  { key: 'driverInactivityHours', value: 4 },
  { key: 'matchingMaxAttempts', value: 3 },
  { key: 'matchingTimeoutSeconds', value: 60 },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connecté à MongoDB');

  // Districts
  await District.deleteMany({});
  await District.insertMany(districts);
  console.log(`${districts.length} quartiers insérés`);

  // Config
  for (const c of configs) {
    await Config.findOneAndUpdate({ key: c.key }, c, { upsert: true });
  }
  console.log(`${configs.length} configs insérées`);

  // Admin user
  const adminPhone = process.env.ADMIN_PHONE || '+22700000000';
  await User.findOneAndUpdate(
    { phone: adminPhone },
    { phone: adminPhone, name: 'Admin', role: 'admin', status: 'active' },
    { upsert: true }
  );
  console.log(`Admin créé: ${adminPhone}`);

  await mongoose.disconnect();
  console.log('Seed terminé');
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
