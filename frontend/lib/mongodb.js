import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "ai_content_checker";

if (!uri) {
  throw new Error("MONGODB_URI is not set. Copy .env.local.example to .env.local.");
}

let clientPromise;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = new MongoClient(uri).connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  clientPromise = new MongoClient(uri).connect();
}

export async function getDb() {
  const client = await clientPromise;
  return client.db(dbName);
}

export async function getUsers() {
  return (await getDb()).collection("users");
}

export async function getScans() {
  return (await getDb()).collection("scans");
}
