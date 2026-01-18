import type {
  IStorageAdapter,
  IVoiceStorage,
  StoredVoiceSettings,
  VoiceSystemConfig,
  Voice,
  StorageKey,
} from '@lnflash/voice-services-core';
import { createStorageKey } from '@lnflash/voice-services-core';

const KEYS = {
  userSettings: (userId: string): StorageKey => createStorageKey(`user:${userId}:settings`),
  systemConfig: createStorageKey('system:config'),
  voices: createStorageKey('voices:all'),
  defaultVoice: createStorageKey('voices:default'),
} as const;

export class VoiceStorage implements IVoiceStorage {
  constructor(private readonly adapter: IStorageAdapter) {}

  async getUserSettings(userId: string): Promise<StoredVoiceSettings | null> {
    const result = await this.adapter.get(KEYS.userSettings(userId));
    if (result === null) {
      return null;
    }
    return result as StoredVoiceSettings;
  }

  async setUserSettings(userId: string, settings: Readonly<StoredVoiceSettings>): Promise<void> {
    await this.adapter.set(KEYS.userSettings(userId), settings);
  }

  async deleteUserSettings(userId: string): Promise<boolean> {
    return this.adapter.delete(KEYS.userSettings(userId));
  }

  async getSystemConfig(): Promise<VoiceSystemConfig | null> {
    const result = await this.adapter.get(KEYS.systemConfig);
    if (result === null) {
      return null;
    }
    return result as VoiceSystemConfig;
  }

  async setSystemConfig(config: Readonly<VoiceSystemConfig>): Promise<void> {
    await this.adapter.set(KEYS.systemConfig, config);
  }

  async getVoices(): Promise<readonly Voice[]> {
    const result = await this.adapter.get(KEYS.voices);
    if (result === null) {
      return [];
    }
    return result as readonly Voice[];
  }

  async addVoice(voice: Readonly<Voice>): Promise<void> {
    const voices = await this.getVoices();
    const existing = voices.findIndex((v) => v.id === voice.id);

    const updatedVoices: Voice[] =
      existing >= 0
        ? [...voices.slice(0, existing), voice, ...voices.slice(existing + 1)]
        : [...voices, voice];

    await this.adapter.set(KEYS.voices, updatedVoices);
  }

  async removeVoice(voiceId: string): Promise<boolean> {
    const voices = await this.getVoices();
    const filtered = voices.filter((v) => v.id !== voiceId);

    if (filtered.length === voices.length) {
      return false;
    }

    await this.adapter.set(KEYS.voices, filtered);

    const defaultVoice = await this.getDefaultVoice();
    if (defaultVoice !== null && defaultVoice.id === voiceId) {
      await this.adapter.delete(KEYS.defaultVoice);
    }

    return true;
  }

  async getDefaultVoice(): Promise<Voice | null> {
    const defaultId = await this.adapter.get(KEYS.defaultVoice);
    if (defaultId === null || typeof defaultId !== 'string') {
      return null;
    }

    const voices = await this.getVoices();
    return voices.find((v) => v.id === defaultId) ?? null;
  }

  async setDefaultVoice(voiceId: string): Promise<void> {
    const voices = await this.getVoices();
    const voice = voices.find((v) => v.id === voiceId);

    if (voice === undefined) {
      throw new Error(`Voice with id "${voiceId}" not found`);
    }

    await this.adapter.set(KEYS.defaultVoice, voiceId);
  }
}
