import type { StorageAdapter } from '../core/storage';
import type { RepForgePersistedState } from '../core/types';

const DB_NAME = 'repforge_db';
const STORE_NAME = 'app_state';
const STATE_KEY = 'singleton_v1';
const FALLBACK_LS_KEY = 'repforge_fallback_state_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export class IndexedDbStorageAdapter implements StorageAdapter {
  async load(): Promise<RepForgePersistedState | null> {
    try {
      const db = await openDb();
      return await new Promise<RepForgePersistedState | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve((req.result as RepForgePersistedState) ?? null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      try {
        const raw = localStorage.getItem(FALLBACK_LS_KEY);
        return raw ? (JSON.parse(raw) as RepForgePersistedState) : null;
      } catch {
        return null;
      }
    }
  }

  async save(state: RepForgePersistedState): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(state, STATE_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      try {
        localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors in private browsing
      }
    }
  }

  async clear(): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(FALLBACK_LS_KEY);
    } catch {
      // ignore
    }
  }
}

export const webStorageAdapter = new IndexedDbStorageAdapter();
