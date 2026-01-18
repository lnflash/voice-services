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

const STORAGE_PREFIX = '@lnflash/voice:';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export class LocalStorageAdapter implements IStorageAdapter {
  private readonly prefix: string;

  constructor(prefix: string = STORAGE_PREFIX) {
    this.prefix = prefix;
  }

  get(key: StorageKey): Promise<StorableValue | null> {
    if (!isBrowser()) {
      return Promise.resolve(null);
    }

    const raw = window.localStorage.getItem(this.prefixedKey(key));
    if (raw === null) {
      return Promise.resolve(null);
    }

    const item = this.parseItem(raw);
    if (item === null) {
      return Promise.resolve(null);
    }

    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      window.localStorage.removeItem(this.prefixedKey(key));
      return Promise.resolve(null);
    }

    return Promise.resolve(item.value);
  }

  set(key: StorageKey, value: StorableValue, ttl?: TTLSeconds): Promise<void> {
    if (!isBrowser()) {
      return Promise.resolve();
    }

    const expiresAt =
      ttl !== undefined && ttl > 0 ? Date.now() + ttl * 1000 : null;

    const item: StoredItem = {
      value,
      expiresAt,
    };

    window.localStorage.setItem(this.prefixedKey(key), JSON.stringify(item));
    return Promise.resolve();
  }

  delete(key: StorageKey): Promise<boolean> {
    if (!isBrowser()) {
      return Promise.resolve(false);
    }

    const prefixed = this.prefixedKey(key);
    const existed = window.localStorage.getItem(prefixed) !== null;
    window.localStorage.removeItem(prefixed);
    return Promise.resolve(existed);
  }

  async exists(key: StorageKey): Promise<boolean> {
    if (!isBrowser()) {
      return false;
    }

    const raw = window.localStorage.getItem(this.prefixedKey(key));
    if (raw === null) {
      return false;
    }

    const item = this.parseItem(raw);
    if (item === null) {
      return false;
    }

    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      await this.delete(key);
      return false;
    }

    return true;
  }

  keys(pattern: string): Promise<readonly StorageKey[]> {
    if (!isBrowser()) {
      return Promise.resolve([]);
    }

    const regex = this.patternToRegex(pattern);
    const matchedKeys: StorageKey[] = [];
    const now = Date.now();

    for (let i = 0; i < window.localStorage.length; i++) {
      const fullKey = window.localStorage.key(i);
      if (fullKey === null) {
        continue;
      }
      if (!fullKey.startsWith(this.prefix)) {
        continue;
      }

      const key = fullKey.slice(this.prefix.length);
      const raw = window.localStorage.getItem(fullKey);

      if (raw !== null) {
        const item = this.parseItem(raw);
        if (item !== null && item.expiresAt !== null && now > item.expiresAt) {
          window.localStorage.removeItem(fullKey);
          continue;
        }
      }

      if (regex.test(key)) {
        matchedKeys.push(key as StorageKey);
      }
    }

    return Promise.resolve(matchedKeys);
  }

  clear(): Promise<void> {
    if (!isBrowser()) {
      return Promise.resolve();
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key === null) {
        continue;
      }
      if (key.startsWith(this.prefix)) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }

    return Promise.resolve();
  }

  private prefixedKey(key: StorageKey): string {
    return `${this.prefix}${key}`;
  }

  private parseItem(raw: string): StoredItem | null {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'value' in parsed &&
        'expiresAt' in parsed
      ) {
        const obj = parsed as { value: unknown; expiresAt: unknown };
        if (
          obj.expiresAt === null ||
          typeof obj.expiresAt === 'number'
        ) {
          return {
            value: obj.value as StorableValue,
            expiresAt: obj.expiresAt,
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  private patternToRegex(pattern: string): RegExp {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${escaped}$`);
  }
}
