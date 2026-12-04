
const mongoose = require('mongoose');

let memoryServer = null;
let usingMemoryDb = false;

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error(
      'MONGO_URI is missing. Check backend/.env and dotenv configuration.'
    );
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    usingMemoryDb = false;
    console.log('[DB] Connected to MongoDB Atlas successfully');

    return { mode: 'mongodb', uri: 'Atlas connection' };
  } catch (err) {
    if (process.env.MONGO_FALLBACK_MEMORY !== 'true') {
      throw err;
    }

    console.warn(
      `[DB] Atlas unavailable (${err.message}). Starting in-memory fallback...`
    );

    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();

    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);

    usingMemoryDb = true;
    console.log('[DB] Connected to in-memory MongoDB fallback');

    return { mode: 'memory', uri: 'In-memory database' };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();

  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

function isUsingMemoryDb() {
  return usingMemoryDb;
}

module.exports = { connectDB, disconnectDB, isUsingMemoryDb };

