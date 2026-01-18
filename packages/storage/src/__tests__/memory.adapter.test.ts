import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStorageAdapter } from '../adapters/memory.adapter';
import { createStorageKey, createTTL } from '@lnflash/voice-services-core';

describe('MemoryStorageAdapter', () => {
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
  });

  describe('get', () => {
    it('returns null for non-existent key', async () => {
      const result = await adapter.get(createStorageKey('missing'));
      expect(result).toBeNull();
    });

    it('returns stored value', async () => {
      const key = createStorageKey('test');
      await adapter.set(key, 'value');
      const result = await adapter.get(key);
      expect(result).toBe('value');
    });

    it('returns null for expired key', async () => {
      const key = createStorageKey('expiring');
      await adapter.set(key, 'value', createTTL(1));
      
      await new Promise((resolve) => setTimeout(resolve, 1100));
      
      const result = await adapter.get(key);
      expect(result).toBeNull();
    });

    it('returns value for non-expired key', async () => {
      const key = createStorageKey('not-expiring');
      await adapter.set(key, 'value', createTTL(60));
      
      const result = await adapter.get(key);
      expect(result).toBe('value');
    });
  });

  describe('set', () => {
    it('stores string value', async () => {
      const key = createStorageKey('string');
      await adapter.set(key, 'hello');
      expect(await adapter.get(key)).toBe('hello');
    });

    it('stores number value', async () => {
      const key = createStorageKey('number');
      await adapter.set(key, 42);
      expect(await adapter.get(key)).toBe(42);
    });

    it('stores boolean value', async () => {
      const key = createStorageKey('boolean');
      await adapter.set(key, true);
      expect(await adapter.get(key)).toBe(true);
    });

    it('stores null value', async () => {
      const key = createStorageKey('null');
      await adapter.set(key, null);
      expect(await adapter.get(key)).toBeNull();
    });

    it('stores record value', async () => {
      const key = createStorageKey('record');
      const data: Record<string, string | number> = { name: 'test', count: 5 };
      await adapter.set(key, data);
      expect(await adapter.get(key)).toEqual(data);
    });

    it('overwrites existing value', async () => {
      const key = createStorageKey('overwrite');
      await adapter.set(key, 'first');
      await adapter.set(key, 'second');
      expect(await adapter.get(key)).toBe('second');
    });

    it('stores with TTL', async () => {
      const key = createStorageKey('ttl');
      await adapter.set(key, 'value', createTTL(3600));
      expect(await adapter.get(key)).toBe('value');
    });

    it('stores without TTL (no expiry)', async () => {
      const key = createStorageKey('no-ttl');
      await adapter.set(key, 'permanent');
      expect(await adapter.get(key)).toBe('permanent');
    });
  });

  describe('delete', () => {
    it('returns true when deleting existing key', async () => {
      const key = createStorageKey('to-delete');
      await adapter.set(key, 'value');
      const result = await adapter.delete(key);
      expect(result).toBe(true);
    });

    it('returns false when deleting non-existent key', async () => {
      const key = createStorageKey('non-existent');
      const result = await adapter.delete(key);
      expect(result).toBe(false);
    });

    it('removes value after delete', async () => {
      const key = createStorageKey('deleted');
      await adapter.set(key, 'value');
      await adapter.delete(key);
      expect(await adapter.get(key)).toBeNull();
    });
  });

  describe('exists', () => {
    it('returns true for existing key', async () => {
      const key = createStorageKey('exists');
      await adapter.set(key, 'value');
      const result = await adapter.exists(key);
      expect(result).toBe(true);
    });

    it('returns false for non-existent key', async () => {
      const key = createStorageKey('not-exists');
      const result = await adapter.exists(key);
      expect(result).toBe(false);
    });

    it('returns false for expired key', async () => {
      const key = createStorageKey('expired');
      await adapter.set(key, 'value', createTTL(1));
      
      await new Promise((resolve) => setTimeout(resolve, 1100));
      
      const result = await adapter.exists(key);
      expect(result).toBe(false);
    });
  });

  describe('keys', () => {
    it('returns empty array when no keys', async () => {
      const result = await adapter.keys('*');
      expect(result).toEqual([]);
    });

    it('returns all keys with wildcard pattern', async () => {
      await adapter.set(createStorageKey('key1'), 'value1');
      await adapter.set(createStorageKey('key2'), 'value2');
      const result = await adapter.keys('*');
      expect(result).toHaveLength(2);
      expect(result).toContain('key1');
      expect(result).toContain('key2');
    });

    it('returns matching keys with prefix pattern', async () => {
      await adapter.set(createStorageKey('user:1'), 'value1');
      await adapter.set(createStorageKey('user:2'), 'value2');
      await adapter.set(createStorageKey('config'), 'value3');
      const result = await adapter.keys('user:*');
      expect(result).toHaveLength(2);
      expect(result).toContain('user:1');
      expect(result).toContain('user:2');
    });

    it('returns matching keys with suffix pattern', async () => {
      await adapter.set(createStorageKey('a.json'), 'value1');
      await adapter.set(createStorageKey('b.json'), 'value2');
      await adapter.set(createStorageKey('c.txt'), 'value3');
      const result = await adapter.keys('*.json');
      expect(result).toHaveLength(2);
    });

    it('filters out expired keys', async () => {
      await adapter.set(createStorageKey('permanent'), 'value1');
      await adapter.set(createStorageKey('expiring'), 'value2', createTTL(1));
      
      await new Promise((resolve) => setTimeout(resolve, 1100));
      
      const result = await adapter.keys('*');
      expect(result).toHaveLength(1);
      expect(result).toContain('permanent');
    });

    it('handles single character wildcard', async () => {
      await adapter.set(createStorageKey('key1'), 'value1');
      await adapter.set(createStorageKey('key2'), 'value2');
      await adapter.set(createStorageKey('key10'), 'value3');
      const result = await adapter.keys('key?');
      expect(result).toHaveLength(2);
    });
  });

  describe('clear', () => {
    it('removes all keys', async () => {
      await adapter.set(createStorageKey('key1'), 'value1');
      await adapter.set(createStorageKey('key2'), 'value2');
      await adapter.clear();
      const result = await adapter.keys('*');
      expect(result).toEqual([]);
    });

    it('works on empty storage', async () => {
      await adapter.clear();
      const result = await adapter.keys('*');
      expect(result).toEqual([]);
    });
  });
});
