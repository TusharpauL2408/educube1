import mongoose from "mongoose";
import { env } from "./env";

declare global {
  // eslint-disable-next-line no-var
  var _mongooseConn:
    | { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
    | undefined;
}

const cached =
  global._mongooseConn || { conn: null, promise: null };

export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (!cached.promise) {
    cached.promise = mongoose.connect(env.MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10_000,
    });
  }
  cached.conn = await cached.promise;
  global._mongooseConn = cached;
  return cached.conn;
}

export async function isDBHealthy(): Promise<boolean> {
  try {
    const conn = await connectDB();
    return conn.connection.readyState === 1;
  } catch {
    return false;
  }
}
