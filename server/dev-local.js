import http from 'http';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB } from './config/db.js';
import { createApp } from './server.js';
import { initSocket } from './config/socket.js';
import { runSeed } from './seeds/seed.js';
import User from './models/User.js';

dotenv.config();

const startLocal = async () => {
  const PORT = process.env.PORT || 5000;
  let mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sky_store';
  let memoryServer = null;

  try {
    await connectDB(mongoUri, { serverSelectionTimeoutMS: 2000 });
  } catch {
    console.log('Local MongoDB not detected on 27017; launching embedded MongoDB instance...');
    memoryServer = await MongoMemoryServer.create();
    mongoUri = memoryServer.getUri();
    await connectDB(mongoUri);
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('Empty database detected — seeding SKY STORE data...');
    await runSeed({ mongoUri, exitOnFinish: false });
  }

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server, process.env.CLIENT_URL || 'http://localhost:5173');

  server.listen(PORT, () => {
    console.log(`SKY STORE backend running at http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    if (memoryServer) await memoryServer.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startLocal().catch((err) => {
  console.error('Failed to start SKY STORE local dev server:', err);
  process.exit(1);
});
