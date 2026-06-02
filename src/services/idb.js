// TODO: Migrate sqlite storage to OPFS

const DB_NAME = "berea-db";
const DB_VERSION = 1;

let dbPromise = null;

export function openStore() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Store metadata (list of downloaded translations, etc.)
            if (!db.objectStoreNames.contains("meta")) {
                db.createObjectStore("meta");
            }

            // Store SQLite database files (ArrayBuffers / blobs)
            if (!db.objectStoreNames.contains("sqlite")) {
                db.createObjectStore("sqlite");
            }

            // Generic app cache (optional future use)
            if (!db.objectStoreNames.contains("cache")) {
                db.createObjectStore("cache")
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    return dbPromise;
}

// Internal helper
function tx(db, storeName, mode = "readonly") {
    const transaction = db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
}

export async function get(storeName, key) {
    const db = await openStore();

    return new Promise((resolve, reject) => {
        const store = tx(db, storeName);
        const request = store.get(key);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export async function set(storeName, key, value) {
    const db = await openStore();

    return new Promise((resolve, reject) => {
        const store = tx(db, storeName, "readwrite");
        const request = store.put(value, key);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}

export async function del(storeName, key) {
    const db = await openStore();

    return new Promise((resolve, reject) => {
        const store = tx(db, storeName, "readwrite");
        const request = store.delete(key);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}

export async function getAllKeys(storeName) {
    const db = await openStore();

    return new Promise((resolve, reject) => {
        const store = tx(db, storeName);
        const request = store.getAllKeys();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export async function clearStore(storeName) {
    const db = await openStore();

    return new Promise((resolve, reject) => {
        const store = tx(db, storeName, "readwrite");
        const request = store.clear();

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}