import type { IStorageAdapter } from '@lnflash/voice-services-core';
import { MemoryStorageAdapter } from './adapters/memory.adapter';
import { LocalStorageAdapter } from './adapters/local-storage.adapter';
import { IndexedDBAdapter } from './adapters/indexed-db.adapter';

export type StorageAdapterId = 'memory' | 'localStorage' | 'indexedDB';

export interface StorageFactoryConfig {
  readonly adapter: StorageAdapterId;
  readonly prefix?: string;
  readonly dbName?: string;
  readonly storeName?: string;
}

export class StorageFactory {
  static create(config: StorageFactoryConfig): IStorageAdapter {
    switch (config.adapter) {
      case 'memory':
        return new MemoryStorageAdapter();

      case 'localStorage':
        return new LocalStorageAdapter(config.prefix);

      case 'indexedDB':
        return new IndexedDBAdapter(config.dbName, config.storeName);

      default: {
        const exhaustiveCheck: never = config.adapter;
        throw new Error(`Unknown storage adapter: ${String(exhaustiveCheck)}`);
      }
    }
  }

  static createMemory(): MemoryStorageAdapter {
    return new MemoryStorageAdapter();
  }

  static createLocalStorage(prefix?: string): LocalStorageAdapter {
    return new LocalStorageAdapter(prefix);
  }

  static createIndexedDB(dbName?: string, storeName?: string): IndexedDBAdapter {
    return new IndexedDBAdapter(dbName, storeName);
  }

  static isAvailable(adapter: StorageAdapterId): boolean {
    switch (adapter) {
      case 'memory':
        return true;

      case 'localStorage':
        return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

      case 'indexedDB':
        return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';

      default: {
        const exhaustiveCheck: never = adapter;
        throw new Error(`Unknown storage adapter: ${String(exhaustiveCheck)}`);
      }
    }
  }

  static getBestAvailable(): StorageAdapterId {
    if (this.isAvailable('indexedDB')) {
      return 'indexedDB';
    }
    if (this.isAvailable('localStorage')) {
      return 'localStorage';
    }
    return 'memory';
  }
}
