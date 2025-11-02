import { openDB, DBSchema, IDBPDatabase } from "idb";

interface PublicKeyDB extends DBSchema {
  publicKey: {
    key: string;
    value: string;
  };
}

let db: IDBPDatabase<PublicKeyDB> | null = null;

async function getDB(): Promise<IDBPDatabase<PublicKeyDB>> {
  if (db) return db;
  db = await openDB<PublicKeyDB>("fhevm-public-key", 1, {
    upgrade(db) {
      db.createObjectStore("publicKey");
    },
  });
  return db;
}

export async function publicKeyStorageGet(key: string): Promise<string | undefined> {
  const database = await getDB();
  return database.get("publicKey", key);
}

export async function publicKeyStorageSet(key: string, value: string): Promise<void> {
  const database = await getDB();
  await database.put("publicKey", value, key);
}




