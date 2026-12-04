require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { ensureSeeded } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const seedRes = await ensureSeeded(false);
    if (seedRes.seeded) {
      console.log(`[Seed] Initialized demo data: ${seedRes.departments} departments, ${seedRes.users} users, ${seedRes.complaints} sample complaints.`);
    }

    app.listen(PORT, () => {
      console.log(`[Server] CivicAI Backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup error:', err);
    process.exit(1);
  }
}

startServer();
