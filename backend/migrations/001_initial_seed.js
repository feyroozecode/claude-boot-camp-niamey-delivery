require('dotenv').config();
const mongoose = require('mongoose');

const districts = require('../seed/districts');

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

async function up(db) {
  const District = db.model('District');
  const Config = db.model('Config');
  const User = db.model('User');

  await District.deleteMany({});
  await District.insertMany(districts);

  for (const c of configs) {
    await Config.findOneAndUpdate({ key: c.key }, c, { upsert: true });
  }

  const adminPhone = process.env.ADMIN_PHONE || '+22700000000';
  await User.findOneAndUpdate(
    { phone: adminPhone },
    { phone: adminPhone, name: 'Admin', role: 'admin', status: 'active' },
    { upsert: true }
  );

  console.log('Migration 001_initial_seed completed');
}

module.exports = { up };