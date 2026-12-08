/**
 * Persistência local (IndexedDB + localStorage fallback)
 * Preparado para futura sincronização com Supabase.
 */

const DB_NAME = 'nexus-ai-v2';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('checkpoints')) {
        db.createObjectStore('checkpoints');
      }
      if (!db.objectStoreNames.contains('memory')) {
        db.createObjectStore('memory');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCheckpoint(key, data) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('checkpoints', 'readwrite');
      tx.objectStore('checkpoints').put(data, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    // Fallback localStorage
    localStorage.setItem(`nexus_cp_${key}`, JSON.stringify(data));
    return true;
  }
}

export async function loadCheckpoint(key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('checkpoints', 'readonly');
      const req = tx.objectStore('checkpoints').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`nexus_cp_${key}`);
    return raw ? JSON.parse(raw) : null;
  }
}

export async function saveMemory(key, data) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('memory', 'readwrite');
      tx.objectStore('memory').put(data, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(`nexus_mem_${key}`, JSON.stringify(data));
    return true;
  }
}

export async function loadMemory(key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('memory', 'readonly');
      const req = tx.objectStore('memory').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`nexus_mem_${key}`);
    return raw ? JSON.parse(raw) : null;
  }
}
