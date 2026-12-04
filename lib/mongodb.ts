import mongoose, { type Mongoose } from "mongoose";

declare global {
  var fgcMongoose: { conn: Mongoose | null; promise: Promise<Mongoose> | null } | undefined;
}

const cached = global.fgcMongoose ?? { conn: null, promise: null };
global.fgcMongoose = cached;

export async function connectDB(): Promise<Mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      dbName: "fgc_farewell_2027",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    cached.conn = null;
    throw e;
  }
  return cached.conn;
}
