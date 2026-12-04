require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { ensureSeeded } = require('./seedData');

async function run() {
  const force = process.argv.includes('--force');
  await connectDB();
  const result = await ensureSeeded(force);
  console.log('[Seed]', result);
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed Failed]', err);
  process.exit(1);
});
