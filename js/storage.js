// Local-only storage: localStorage for small settings, IndexedDB for font files.
// Nothing here ever leaves the browser.

const PREFIX = 'lutin.v1.';

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app keeps working without memory.
  }
}

const DB_NAME = 'lutin';
const DB_VERSION = 2; // 2: the elf's photo
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('no-indexeddb'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('fonts')) db.createObjectStore('fonts', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const result = fn(t.objectStore(store));
        t.oncomplete = () => resolve(result && 'result' in result ? result.result : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export const idbGetAll = (store) => tx(store, 'readonly', (s) => s.getAll());
export const idbPut = (store, value) => tx(store, 'readwrite', (s) => s.put(value));
export const idbDelete = (store, key) => tx(store, 'readwrite', (s) => s.delete(key));
export const idbKeys = (store) => tx(store, 'readonly', (s) => s.getAllKeys());

/**
 * Rename rows in one go: `rename(key)` gives the new key, or null to leave the row alone. All in
 * one transaction (every old row removed before the new ones are written, so two rows can swap
 * names): if anything fails, nothing changes. Resolves with the number of rows renamed.
 */
export function idbRenameKeys(store, rename) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, 'readwrite');
        const s = t.objectStore(store);
        const moves = [];
        const cursor = s.openCursor();
        cursor.onsuccess = () => {
          const c = cursor.result;
          if (c) {
            const next = rename(c.primaryKey);
            if (next && next !== c.primaryKey) moves.push({ from: c.primaryKey, row: { ...c.value, [s.keyPath]: next } });
            c.continue();
            return;
          }
          for (const m of moves) s.delete(m.from);
          for (const m of moves) s.put(m.row);
        };
        t.oncomplete = () => resolve(moves.length);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}
