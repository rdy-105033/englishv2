import type { DictionaryEntry } from '../types/vocabulary';

const DB_NAME = 'lexiatlas_cache_db';
const DB_VERSION = 1;
const STORE_NAME = 'dictionary_entries';
const MAX_INDEXED_CACHE_ENTRIES = 5000;

interface CachedRecord {
  key: string;
  entry: DictionaryEntry;
  cachedAt: number;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex('cachedAt', 'cachedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadAllFromIndexedCache(): Promise<Record<string, DictionaryEntry>> {
  const db = await openCacheDb();
  if (!db) return {};

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = Array.isArray(req.result) ? (req.result as CachedRecord[]) : [];
        const map: Record<string, DictionaryEntry> = {};
        for (const rec of records) {
          if (rec?.key && rec?.entry?.word) {
            map[rec.key] = rec.entry;
          }
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve({});
    }
  });
}

export async function saveEntriesToIndexedCache(
  entries: Array<{ key: string; entry: DictionaryEntry }>
): Promise<void> {
  if (entries.length === 0) return;
  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const now = Date.now();
      for (const item of entries) {
        const key = item.key.trim().toLowerCase();
        if (!key || !item.entry?.word) continue;
        store.put({ key, entry: item.entry, cachedAt: now } satisfies CachedRecord);
      }

      // Prune oldest records if exceeding MAX_INDEXED_CACHE_ENTRIES
      const countReq = store.count();
      countReq.onsuccess = () => {
        const total = countReq.result;
        if (total > MAX_INDEXED_CACHE_ENTRIES) {
          const excess = total - MAX_INDEXED_CACHE_ENTRIES;
          const idx = store.index('cachedAt');
          let removed = 0;
          const cursorReq = idx.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor && removed < excess) {
              cursor.delete();
              removed++;
              cursor.continue();
            }
          };
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
