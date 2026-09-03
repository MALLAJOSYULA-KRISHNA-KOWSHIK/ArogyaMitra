/**
 * Offline Storage Utility
 * Provides IndexedDB-backed storage for health records and facilities data,
 * with automatic sync when the app is online.
 */

const DB_NAME = 'arogyamitra_offline';
const DB_VERSION = 2;
const STORES = {
  FACILITIES: 'facilities',
  HEALTH_RECORDS: 'health_records',
  APPOINTMENT_QUEUE: 'appointment_queue',
};

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORES.FACILITIES)) {
        db.createObjectStore(STORES.FACILITIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.HEALTH_RECORDS)) {
        db.createObjectStore(STORES.HEALTH_RECORDS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.APPOINTMENT_QUEUE)) {
        db.createObjectStore(STORES.APPOINTMENT_QUEUE, { autoIncrement: true });
      }
    };
  });
}

/**
 * Save an array of items to a given store (replaces all existing data).
 */
export async function saveToOfflineStore(storeName, items) {
  try {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear(); // Replace with fresh data
    items.forEach((item) => store.put(item));
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch (err) {
    console.error(`[OFFLINE] Failed to save to ${storeName}:`, err);
  }
}

/**
 * Load all items from a given store.
 */
export async function loadFromOfflineStore(storeName) {
  try {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => { db.close(); resolve(request.result || []); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  } catch (err) {
    console.error(`[OFFLINE] Failed to load from ${storeName}:`, err);
    return [];
  }
}

/**
 * Queue an item for later syncing.
 */
export async function addToQueue(storeName, item) {
  try {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.add(item);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => { db.close(); resolve(request.result); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  } catch (err) {
    console.error(`[OFFLINE] Failed to add to queue ${storeName}:`, err);
  }
}

/**
 * Get all queued items, along with their auto-generated keys.
 */
export async function getQueue(storeName) {
  try {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.openCursor();
    const items = [];
    return new Promise((resolve, reject) => {
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          items.push({ key: cursor.key, value: cursor.value });
          cursor.continue();
        } else {
          db.close();
          resolve(items);
        }
      };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  } catch (err) {
    console.error(`[OFFLINE] Failed to get queue ${storeName}:`, err);
    return [];
  }
}

/**
 * Remove an item from the queue by its key.
 */
export async function removeFromQueue(storeName, key) {
  try {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => { db.close(); resolve(); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  } catch (err) {
    console.error(`[OFFLINE] Failed to remove from queue ${storeName}:`, err);
  }
}

/**
 * Haversine formula — calculates distance in km between two lat/lng points.
 * Works entirely on-device, no network needed.
 */
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371.0; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100; // rounded to 2 decimals
}

export { STORES };
