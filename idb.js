// Minimal IndexedDB key-value store (large data: Quran text, translations, custom adhan audio)
const DB_NAME = 'muslim-db';
const STORE = 'kv';
let dbp;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) return reject(new Error('no-idb'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}

function tx(mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const s = t.objectStore(STORE);
    let result;
    const r = fn(s);
    if (r) r.onsuccess = () => { result = r.result; };
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export const idb = {
  get: key => tx('readonly', s => s.get(key)).catch(() => undefined),
  set: (key, val) => tx('readwrite', s => s.put(val, key)),
  del: key => tx('readwrite', s => s.delete(key)).catch(() => { }),
  keys: () => tx('readonly', s => s.getAllKeys()).catch(() => []),
  clear: () => tx('readwrite', s => s.clear()).catch(() => { })
};

export async function persistStorage() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { }
  return false;
}
export async function storageEstimate() {
  try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) { }
  return null;
}
