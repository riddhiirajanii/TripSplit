import { MongoClient, Db } from "mongodb";

const globalForMongo = globalThis as unknown as {
  mongoPromise?: Promise<MongoClient>;
  indexesPromise?: Promise<void>;
};

function getClientPromise(): Promise<MongoClient> {
  if (!process.env.MONGODB_URI) {
    throw new Error("Missing MONGODB_URI. Add it to your environment variables.");
  }

  if (!globalForMongo.mongoPromise) {
    const promise = new MongoClient(process.env.MONGODB_URI).connect().catch((err) => {
      globalForMongo.mongoPromise = undefined;
      throw err;
    });
    globalForMongo.mongoPromise = promise;
  }

  return globalForMongo.mongoPromise;
}

async function ensureIndexes(db: Db): Promise<void> {
  if (!globalForMongo.indexesPromise) {
    globalForMongo.indexesPromise = Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("trips").createIndex({ "members.userId": 1, updatedAt: -1 }),
      db.collection("trips").createIndex({ joinCode: 1 }, { unique: true }),
      db.collection("invites").createIndex({ tokenHash: 1 }, { unique: true }),
      db.collection("invites").createIndex({ tripId: 1 }),
    ])
      .then(() => undefined)
      .catch((err) => {
        globalForMongo.indexesPromise = undefined;
        throw err;
      });
  }

  await globalForMongo.indexesPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  const db = client.db(process.env.MONGODB_DB || "tripsplit");
  await ensureIndexes(db);
  return db;
}

/**
 * Central compatibility adapter for MongoDB update operators.
 *
 * MongoDB driver's TypeScript definitions can reject valid updates to
 * schemaless nested arrays such as members and expenses. Keep the cast here
 * rather than repeating `as any` throughout API routes. Runtime updates
 * are passed to the MongoDB driver unchanged.
 */
export function mongoUpdate<T extends object>(update: T): any {
  return update;
}
