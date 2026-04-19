require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const Migration = mongoose.model('Migration', new mongoose.Schema({
  name: { type: String, required: true },
  appliedAt: { type: Date, default: Date.now }
}, { timestamps: true }), 'migrations');

async function getAppliedMigrations() {
  const migrations = await Migration.find({}).lean();
  return new Set(migrations.map(m => m.name));
}

async function runMigrations() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connecté à MongoDB');

  const migrationsDir = path.join(__dirname);
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.js') && f !== 'run.js')
    .sort();

  const applied = await getAppliedMigrations();
  console.log(`Migrations applied: ${[...applied].join(', ') || 'none'}`);

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`Skipping ${file} (already applied)`);
      continue;
    }

    console.log(`Applying ${file}...`);
    const migration = require(path.join(migrationsDir, file));
    const db = { model: (name) => mongoose.model(name) };
    await migration.up(db);
    await Migration.create({ name: file });
    console.log(`${file} applied`);
  }

  await mongoose.disconnect();
  console.log('Migrations completed');
}

runMigrations().catch(err => {
  console.error(err);
  process.exit(1);
});