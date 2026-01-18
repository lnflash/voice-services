import { describe, it, expect } from 'vitest';
import { StorageFactory } from '../factory';
import { MemoryStorageAdapter } from '../adapters/memory.adapter';
import { LocalStorageAdapter } from '../adapters/local-storage.adapter';
import { IndexedDBAdapter } from '../adapters/indexed-db.adapter';

describe('StorageFactory', () => {
  describe('create', () => {
    it('creates MemoryStorageAdapter', () => {
      const adapter = StorageFactory.create({ adapter: 'memory' });
      expect(adapter).toBeInstanceOf(MemoryStorageAdapter);
    });

    it('creates LocalStorageAdapter', () => {
      const adapter = StorageFactory.create({ adapter: 'localStorage' });
      expect(adapter).toBeInstanceOf(LocalStorageAdapter);
    });

    it('creates LocalStorageAdapter with custom prefix', () => {
      const adapter = StorageFactory.create({ 
        adapter: 'localStorage', 
        prefix: 'custom:' 
      });
      expect(adapter).toBeInstanceOf(LocalStorageAdapter);
    });

    it('creates IndexedDBAdapter', () => {
      const adapter = StorageFactory.create({ adapter: 'indexedDB' });
      expect(adapter).toBeInstanceOf(IndexedDBAdapter);
    });

    it('creates IndexedDBAdapter with custom db name', () => {
      const adapter = StorageFactory.create({ 
        adapter: 'indexedDB', 
        dbName: 'custom-db' 
      });
      expect(adapter).toBeInstanceOf(IndexedDBAdapter);
    });

    it('creates IndexedDBAdapter with custom store name', () => {
      const adapter = StorageFactory.create({ 
        adapter: 'indexedDB', 
        storeName: 'custom-store' 
      });
      expect(adapter).toBeInstanceOf(IndexedDBAdapter);
    });

    it('throws for unknown adapter', () => {
      expect(() => 
        StorageFactory.create({ adapter: 'unknown' as 'memory' })
      ).toThrow('Unknown storage adapter');
    });
  });

  describe('createMemory', () => {
    it('creates MemoryStorageAdapter', () => {
      const adapter = StorageFactory.createMemory();
      expect(adapter).toBeInstanceOf(MemoryStorageAdapter);
    });
  });

  describe('createLocalStorage', () => {
    it('creates LocalStorageAdapter with default prefix', () => {
      const adapter = StorageFactory.createLocalStorage();
      expect(adapter).toBeInstanceOf(LocalStorageAdapter);
    });

    it('creates LocalStorageAdapter with custom prefix', () => {
      const adapter = StorageFactory.createLocalStorage('test:');
      expect(adapter).toBeInstanceOf(LocalStorageAdapter);
    });
  });

  describe('createIndexedDB', () => {
    it('creates IndexedDBAdapter with defaults', () => {
      const adapter = StorageFactory.createIndexedDB();
      expect(adapter).toBeInstanceOf(IndexedDBAdapter);
    });

    it('creates IndexedDBAdapter with custom names', () => {
      const adapter = StorageFactory.createIndexedDB('my-db', 'my-store');
      expect(adapter).toBeInstanceOf(IndexedDBAdapter);
    });
  });

  describe('isAvailable', () => {
    it('returns true for memory', () => {
      expect(StorageFactory.isAvailable('memory')).toBe(true);
    });

    it('returns false for localStorage in Node.js', () => {
      expect(StorageFactory.isAvailable('localStorage')).toBe(false);
    });

    it('returns false for indexedDB in Node.js', () => {
      expect(StorageFactory.isAvailable('indexedDB')).toBe(false);
    });

    it('throws for unknown adapter', () => {
      expect(() => 
        StorageFactory.isAvailable('unknown' as 'memory')
      ).toThrow('Unknown storage adapter');
    });
  });

  describe('getBestAvailable', () => {
    it('returns memory in Node.js environment', () => {
      const best = StorageFactory.getBestAvailable();
      expect(best).toBe('memory');
    });
  });
});
