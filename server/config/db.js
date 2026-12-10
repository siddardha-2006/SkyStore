import mongoose from 'mongoose';

let isReplicaSetSupported = null;

export const connectDB = async (mongoUri, options = {}) => {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sky_store';
  const conn = await mongoose.connect(uri, options);

  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    isReplicaSetSupported = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    isReplicaSetSupported = false;
  }

  console.log(`MongoDB connected: ${conn.connection.host} (transactions: ${isReplicaSetSupported ? 'enabled' : 'atomic-fallback'})`);
  return conn;
};

export const canUseTransactions = () => Boolean(isReplicaSetSupported);
