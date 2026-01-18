import { describe, it, expect } from 'vitest';
import { createStorageKey, createTTL, NO_EXPIRY } from '../interfaces/storage.interface';

describe('storage.interface', () => {
  describe('createStorageKey', () => {
    it('creates valid storage key', () => {
      const key = createStorageKey('my-key');
      expect(key).toBe('my-key');
    });

    it('creates storage key with special characters', () => {
      const key = createStorageKey('user:123:settings');
      expect(key).toBe('user:123:settings');
    });

    it('creates storage key with dots', () => {
      const key = createStorageKey('config.system.voice');
      expect(key).toBe('config.system.voice');
    });

    it('throws for empty string', () => {
      expect(() => createStorageKey('')).toThrow(Error);
      expect(() => createStorageKey('')).toThrow('Storage key cannot be empty');
    });

    it('throws for whitespace only string', () => {
      expect(() => createStorageKey('   ')).toThrow(Error);
      expect(() => createStorageKey('\t\n')).toThrow('Storage key cannot be empty');
    });
  });

  describe('createTTL', () => {
    it('creates valid TTL at zero (no expiry)', () => {
      const ttl = createTTL(0);
      expect(ttl).toBe(0);
    });

    it('creates valid TTL at 1 second', () => {
      const ttl = createTTL(1);
      expect(ttl).toBe(1);
    });

    it('creates valid TTL for 1 hour', () => {
      const ttl = createTTL(3600);
      expect(ttl).toBe(3600);
    });

    it('creates valid TTL for 24 hours', () => {
      const ttl = createTTL(86400);
      expect(ttl).toBe(86400);
    });

    it('throws for negative value', () => {
      expect(() => createTTL(-1)).toThrow(RangeError);
      expect(() => createTTL(-100)).toThrow('TTL must be a non-negative integer');
    });

    it('throws for non-integer value', () => {
      expect(() => createTTL(1.5)).toThrow(RangeError);
      expect(() => createTTL(100.1)).toThrow('TTL must be a non-negative integer');
    });
  });

  describe('NO_EXPIRY constant', () => {
    it('NO_EXPIRY is 0', () => {
      expect(NO_EXPIRY).toBe(0);
    });
  });
});
