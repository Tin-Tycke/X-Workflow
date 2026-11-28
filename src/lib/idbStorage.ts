import type { StateStorage } from "zustand/middleware";

const DB_NAME = "x-workflow-db";
const STORE_NAME = "kv";
const DB_VERSION = 1;

const memoryFallback = new Map<string, string>();
const writeQueues = new Map<string, Promise<void>>();

/**
 * Serializes async IndexedDB writes per storage key so rapid updates
 * (e.g. reordering sections + typing) can never finish out of order.
 */
function enqueueWrite(key: string, task: () => Promise<void>): Promise<void> {
  const prev = writeQueues.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  writeQueues.set(key, next);
  return next;
}

function hasIndexedDB(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.indexedDB !== "undefined" &&
    window.indexedDB !== null
  );
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => {
      resolve(typeof req.result === "string" ? req.result : null);
    };
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbRemove(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Zustand StateStorage backed by IndexedDB (no 5MB localStorage quota limit).
 * Automatically migrates existing localStorage data on first read and falls
 * back gracefully in SSR or environments without IndexedDB (e.g. jsdom).
 */
export const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === "undefined") return null;

    if (!hasIndexedDB()) {
      try {
        return window.localStorage.getItem(name) ?? memoryFallback.get(name) ?? null;
      } catch {
        return memoryFallback.get(name) ?? null;
      }
    }

    try {
      const existing = await idbGet(name);
      if (existing !== null) return existing;

      // One-time migration from legacy localStorage key
      try {
        const legacy = window.localStorage.getItem(name);
        if (legacy !== null) {
          await idbSet(name, legacy);
          window.localStorage.removeItem(name);
          return legacy;
        }
      } catch {
        // ignore localStorage errors
      }
      return null;
    } catch {
      return memoryFallback.get(name) ?? null;
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (typeof window === "undefined") return;

    if (!hasIndexedDB()) {
      memoryFallback.set(name, value);
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // QuotaExceededError safely ignored when falling back to memory
      }
      return;
    }

    await enqueueWrite(name, async () => {
      try {
        await idbSet(name, value);
      } catch {
        memoryFallback.set(name, value);
      }
    });
  },

  removeItem: async (name: string): Promise<void> => {
    if (typeof window === "undefined") return;
    memoryFallback.delete(name);

    if (!hasIndexedDB()) {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // ignore
      }
      return;
    }

    await enqueueWrite(name, async () => {
      try {
        await idbRemove(name);
      } catch {
        // ignore
      }
    });
  },
};
