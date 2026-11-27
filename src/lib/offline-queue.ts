import { openDB, IDBPDatabase } from "idb";
import { OfflineQueueItem } from "./types";

const DB_NAME = "justifpro-offline-db";
const STORE_NAME = "capture_queue";

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    },
  });
}

export async function enqueueOfflineCapture(item: OfflineQueueItem): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await getDb();
  await db.put(STORE_NAME, item);
}

export async function listOfflineQueue(): Promise<OfflineQueueItem[]> {
  if (typeof window === "undefined") return [];
  const db = await getDb();
  return db.getAll(STORE_NAME);
}

export async function removeOfflineQueueItem(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function clearOfflineQueue(): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await getDb();
  await db.clear(STORE_NAME);
}
