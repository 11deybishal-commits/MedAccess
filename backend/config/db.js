import mongoose from 'mongoose';

let dbMode = 'disconnected';

export const getDbMode = () => dbMode;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('[DB] MONGODB_URI not set — running in resilient hybrid mode (live OSM + AI + JWT in-memory auth).');
    dbMode = 'in-memory-fallback';
    return null;
  }

  try {
    const conn = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
    });
    dbMode = 'mongodb';
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`[DB] MongoDB unavailable (${error.message}) — continuing in resilient hybrid mode.`);
    dbMode = 'in-memory-fallback';
    return null;
  }
};

export default connectDB;
