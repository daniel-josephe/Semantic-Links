const DB_NAME = 'semantic_links_db';
const DB_VERSION = 1;
const TERMS_STORE = 'saved_terms';

class IndexedDBService {
    constructor() {
        this.db = null;
        this.init();
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = (event) => {
                console.error('Ошибка открытия базы данных:', event.target.error);
                reject(event.target.error);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(TERMS_STORE)) {
                    db.createObjectStore(TERMS_STORE, { keyPath: 'id' });
                }
            };
        });
    }

    async saveTerm(term) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([TERMS_STORE], 'readwrite');
            const store = transaction.objectStore(TERMS_STORE);
            const request = store.put(term);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getTerm(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([TERMS_STORE], 'readonly');
            const store = transaction.objectStore(TERMS_STORE);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllTerms() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([TERMS_STORE], 'readonly');
            const store = transaction.objectStore(TERMS_STORE);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteTerm(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([TERMS_STORE], 'readwrite');
            const store = transaction.objectStore(TERMS_STORE);
            const request = store.delete(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async clearAll() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([TERMS_STORE], 'readwrite');
            const store = transaction.objectStore(TERMS_STORE);
            const request = store.clear();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

export const indexedDBService = new IndexedDBService(); 