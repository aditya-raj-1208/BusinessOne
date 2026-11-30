import { openDB, type IDBPDatabase } from 'idb';
import type { PendingOfflineAction } from '../types';

const DB_NAME = 'businessone-offline';
const STORE_NAME = 'pending-actions';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueOfflineAction(
  action: Omit<PendingOfflineAction, 'id' | 'created_at'>
): Promise<PendingOfflineAction> {
  const db = await getDb();
  const entry: PendingOfflineAction = {
    ...action,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  await db.put(STORE_NAME, entry);
  return entry;
}

export async function getPendingOfflineActions(): Promise<PendingOfflineAction[]> {
  try {
    const db = await getDb();
    return await db.getAll(STORE_NAME);
  } catch {
    return [];
  }
}

export async function removeOfflineAction(id: string): Promise<void> {
  try {
    const db = await getDb();
    await db.delete(STORE_NAME, id);
  } catch {
    // Ignore IDB errors gracefully
  }
}

export async function clearOfflineActions(): Promise<void> {
  try {
    const db = await getDb();
    await db.clear(STORE_NAME);
  } catch {
    // Ignore IDB errors gracefully
  }
}
