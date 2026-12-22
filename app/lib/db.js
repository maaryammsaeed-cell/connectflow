import mongoose from "mongoose";

let cached = globalThis.__cfMongoose;

if (!cached) {
  cached = globalThis.__cfMongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Check your .env.local file.");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      dbName: "connectflow",
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}