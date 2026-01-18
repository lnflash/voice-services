import type { Voice, StoredVoiceSettings, VoiceSystemConfig } from '../types/voice.types';

export type StorageKey = string & { readonly __brand: 'StorageKey' };

export function createStorageKey(key: string): StorageKey {
  if (key === '' || key.trim().length === 0) {
    throw new Error('Storage key cannot be empty');
  }
  return key as StorageKey;
}

export type TTLSeconds = number & { readonly __brand: 'TTLSeconds' };

export function createTTL(seconds: number): TTLSeconds {
  if (!Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('TTL must be a non-negative integer, got ' + String(seconds));
  }
  return seconds as TTLSeconds;
}

export const NO_EXPIRY = 0 as TTLSeconds;

export type StorableValue =
  | string
  | number
  | boolean
  | null
  | StoredVoiceSettings
  | VoiceSystemConfig
  | Voice
  | readonly Voice[]
  | Readonly<Record<string, unknown>>;

export interface IStorageAdapter {
  get(key: StorageKey): Promise<StorableValue | null>;

  set(key: StorageKey, value: StorableValue, ttl?: TTLSeconds): Promise<void>;

  delete(key: StorageKey): Promise<boolean>;

  exists(key: StorageKey): Promise<boolean>;

  keys(pattern: string): Promise<readonly StorageKey[]>;

  clear(): Promise<void>;
}

export interface IVoiceStorage {
  getUserSettings(userId: string): Promise<StoredVoiceSettings | null>;

  setUserSettings(userId: string, settings: Readonly<StoredVoiceSettings>): Promise<void>;

  deleteUserSettings(userId: string): Promise<boolean>;

  getSystemConfig(): Promise<VoiceSystemConfig | null>;

  setSystemConfig(config: Readonly<VoiceSystemConfig>): Promise<void>;

  getVoices(): Promise<readonly Voice[]>;

  addVoice(voice: Readonly<Voice>): Promise<void>;

  removeVoice(voiceId: string): Promise<boolean>;

  getDefaultVoice(): Promise<Voice | null>;

  setDefaultVoice(voiceId: string): Promise<void>;
}
