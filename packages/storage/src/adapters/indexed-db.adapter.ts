import type {
  IStorageAdapter,
  StorageKey,
  StorableValue,
  TTLSeconds,
} from '@lnflash/voice-services-core';

interface StoredItem {
  readonly key: string;
  readonly value: StorableValue;
  readonly expiresAt: number | null;
}

const DEFAULT_DB_NAME = '@lnflash/voice-services';
const DEFAULT_STORE_NAME = 'storage';
const DB_VERSION = 1;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

export class IndexedDBAdapter implements IStorageAdapter {
  private readonly dbName: string;
  private readonly storeName: string;
  private db: IDBDatabase | null = null;
  private initPromise: Promise<IDBDatabase> | null = null;

  constructor(dbName: string = DEFAULT_DB_NAME, storeName: string = DEFAULT_STORE_NAME) {
    this.dbName = dbName;
    this.storeName = storeName;
  }

  private async getDB(): Promise<IDBDatabase | null> {
    if (!isBrowser()) {
      return null;
    }

    if (this.db !== null) {
      return this.db;
    }

    if (this.initPromise !== null) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(this.dbName, DB_VERSION);

      request.onerror = (): void => {
        reject(new Error(`Failed to open IndexedDB: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        this.db = request.result;
        resolve(request.result);
      };

      request.onupgradeneeded = (event): void => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'key' });
        }
      };
    });

    return this.initPromise;
  }

  async get(key: StorageKey): Promise<StorableValue | null> {
    const db = await this.getDB();
    if (db === null) {
      return null;
    }

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      request.onerror = (): void => {
        reject(new Error(`Failed to get key: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        const item = request.result as StoredItem | undefined;
        if (item === undefined) {
          resolve(null);
          return;
        }

        if (item.expiresAt !== null && Date.now() > item.expiresAt) {
          void this.delete(key);
          resolve(null);
          return;
        }

        resolve(item.value);
      };
    });
  }

  async set(key: StorageKey, value: StorableValue, ttl?: TTLSeconds): Promise<void> {
    const db = await this.getDB();
    if (db === null) {
      return;
    }

    const expiresAt =
      ttl !== undefined && ttl > 0 ? Date.now() + ttl * 1000 : null;

    const item: StoredItem = {
      key,
      value,
      expiresAt,
    };

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(item);

      request.onerror = (): void => {
        reject(new Error(`Failed to set key: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        resolve();
      };
    });
  }

  async delete(key: StorageKey): Promise<boolean> {
    const db = await this.getDB();
    if (db === null) {
      return false;
    }

    const exists = await this.exists(key);

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);

      request.onerror = (): void => {
        reject(new Error(`Failed to delete key: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        resolve(exists);
      };
    });
  }

  async exists(key: StorageKey): Promise<boolean> {
    const db = await this.getDB();
    if (db === null) {
      return false;
    }

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      request.onerror = (): void => {
        reject(new Error(`Failed to check key: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        const item = request.result as StoredItem | undefined;
        if (item === undefined) {
          resolve(false);
          return;
        }

        if (item.expiresAt !== null && Date.now() > item.expiresAt) {
          void this.delete(key);
          resolve(false);
          return;
        }

        resolve(true);
      };
    });
  }

  async keys(pattern: string): Promise<readonly StorageKey[]> {
    const db = await this.getDB();
    if (db === null) {
      return [];
    }

    const regex = this.patternToRegex(pattern);

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onerror = (): void => {
        reject(new Error(`Failed to get keys: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        const items = request.result as StoredItem[];
        const now = Date.now();
        const matchedKeys: StorageKey[] = [];

        for (const item of items) {
          if (item.expiresAt !== null && now > item.expiresAt) {
            void this.delete(item.key as StorageKey);
            continue;
          }

          if (regex.test(item.key)) {
            matchedKeys.push(item.key as StorageKey);
          }
        }

        resolve(matchedKeys);
      };
    });
  }

  async clear(): Promise<void> {
    const db = await this.getDB();
    if (db === null) {
      return;
    }

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onerror = (): void => {
        reject(new Error(`Failed to clear store: ${request.error?.message ?? 'Unknown error'}`));
      };

      request.onsuccess = (): void => {
        resolve();
      };
    });
  }

  close(): void {
    if (this.db !== null) {
      this.db.close();
      this.db = null;
    }
    this.initPromise = null;
  }

  private patternToRegex(pattern: string): RegExp {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${escaped}$`);
  }
}
