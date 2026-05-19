// lib/mongo.ts
import { MongoClient, Db } from "mongodb";
import mongoose from "mongoose";
const uri = process.env.MONGO_URI;
if (!uri) throw new Error("MONGODB_ATLAS_URI not set");

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

export async function getDb() : Promise<Db> {
  if (cachedDb) return cachedDb;
  if (!cachedClient) {
    cachedClient = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true } as any);
    await cachedClient.connect();
  }
  cachedDb = cachedClient.db(process.env.MONGODB_DB_NAME || "vector-db");
  return cachedDb;
}
let isConnected = false;

export async function connectToDatabase() {
  if (isConnected) return;

  await mongoose.connect(process.env.MONGO_URI);
  isConnected = true;
}