import type {
  IStorageAdapter,
  StorageKey,
  StorableValue,
  TTLSeconds,
} from '@lnflash/voice-services-core';

interface StoredItem {
  readonly value: StorableValue;
  readonly expiresAt: number | null;
}

export class MemoryStorageAdapter implements IStorageAdapter {
  private readonly store = new Map<string, StoredItem>();

  get(key: StorageKey): Promise<StorableValue | null> {
    const item = this.store.get(key);

    if (item === undefined) {
      return Promise.resolve(null);
    }

    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      this.store.delete(key);
      return Promise.resolve(null);
    }

    return Promise.resolve(item.value);
  }

  set(key: StorageKey, value: StorableValue, ttl?: TTLSeconds): Promise<void> {
    const expiresAt =
      ttl !== undefined && ttl > 0 ? Date.now() + ttl * 1000 : null;

    const item: StoredItem = {
      value,
      expiresAt,
    };

    this.store.set(key, item);
    return Promise.resolve();
  }

  delete(key: StorageKey): Promise<boolean> {
    return Promise.resolve(this.store.delete(key));
  }

  exists(key: StorageKey): Promise<boolean> {
    const item = this.store.get(key);

    if (item === undefined) {
      return Promise.resolve(false);
    }

    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      this.store.delete(key);
      return Promise.resolve(false);
    }

    return Promise.resolve(true);
  }

  keys(pattern: string): Promise<readonly StorageKey[]> {
    const regex = this.patternToRegex(pattern);
    const matchedKeys: StorageKey[] = [];
    const now = Date.now();

    for (const [key, item] of this.store.entries()) {
      if (item.expiresAt !== null && now > item.expiresAt) {
        this.store.delete(key);
        continue;
      }

      if (regex.test(key)) {
        matchedKeys.push(key as StorageKey);
      }
    }

    return Promise.resolve(matchedKeys);
  }

  clear(): Promise<void> {
    this.store.clear();
    return Promise.resolve();
  }

  private patternToRegex(pattern: string): RegExp {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${escaped}$`);
  }
}
