import { describe, it, expect, beforeEach } from 'vitest';
import { VoiceStorage } from '../voice-storage';
import { MemoryStorageAdapter } from '../adapters/memory.adapter';
import type { StoredVoiceSettings, VoiceSystemConfig, Voice } from '@lnflash/voice-services-core';
import { VoiceMode } from '@lnflash/voice-services-core';

describe('VoiceStorage', () => {
  let storage: VoiceStorage;
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
    storage = new VoiceStorage(adapter);
  });

  const createMockVoiceSettings = (userId: string): StoredVoiceSettings => ({
    userId,
    preferences: {
      mode: VoiceMode.ON,
      language: 'en',
    },
    updatedAt: new Date(),
    createdAt: new Date(),
  });

  const createMockVoice = (id: string): Voice => ({
    id,
    name: `Voice ${id}`,
    provider: 'elevenlabs',
    language: 'en',
  });

  const createMockSystemConfig = (): VoiceSystemConfig => ({
    defaultMode: VoiceMode.ON,
    availableVoices: [],
  });

  describe('getUserSettings', () => {
    it('returns null for non-existent user', async () => {
      const result = await storage.getUserSettings('non-existent');
      expect(result).toBeNull();
    });

    it('returns stored settings', async () => {
      const settings = createMockVoiceSettings('user1');
      await storage.setUserSettings('user1', settings);
      const result = await storage.getUserSettings('user1');
      expect(result).toEqual(settings);
    });
  });

  describe('setUserSettings', () => {
    it('stores user settings', async () => {
      const settings = createMockVoiceSettings('user1');
      await storage.setUserSettings('user1', settings);
      const result = await storage.getUserSettings('user1');
      expect(result).toEqual(settings);
    });

    it('overwrites existing settings', async () => {
      const settings1 = createMockVoiceSettings('user1');
      const settings2: StoredVoiceSettings = {
        ...settings1,
        preferences: { ...settings1.preferences, language: 'es' },
      };
      
      await storage.setUserSettings('user1', settings1);
      await storage.setUserSettings('user1', settings2);
      
      const result = await storage.getUserSettings('user1');
      expect(result?.preferences.language).toBe('es');
    });
  });

  describe('deleteUserSettings', () => {
    it('returns true when deleting existing settings', async () => {
      const settings = createMockVoiceSettings('user1');
      await storage.setUserSettings('user1', settings);
      const result = await storage.deleteUserSettings('user1');
      expect(result).toBe(true);
    });

    it('returns false when deleting non-existent settings', async () => {
      const result = await storage.deleteUserSettings('non-existent');
      expect(result).toBe(false);
    });

    it('removes settings after delete', async () => {
      const settings = createMockVoiceSettings('user1');
      await storage.setUserSettings('user1', settings);
      await storage.deleteUserSettings('user1');
      const result = await storage.getUserSettings('user1');
      expect(result).toBeNull();
    });
  });

  describe('getSystemConfig', () => {
    it('returns null when not set', async () => {
      const result = await storage.getSystemConfig();
      expect(result).toBeNull();
    });

    it('returns stored config', async () => {
      const config = createMockSystemConfig();
      await storage.setSystemConfig(config);
      const result = await storage.getSystemConfig();
      expect(result).toEqual(config);
    });
  });

  describe('setSystemConfig', () => {
    it('stores system config', async () => {
      const config = createMockSystemConfig();
      await storage.setSystemConfig(config);
      const result = await storage.getSystemConfig();
      expect(result).toEqual(config);
    });
  });

  describe('getVoices', () => {
    it('returns empty array when no voices', async () => {
      const result = await storage.getVoices();
      expect(result).toEqual([]);
    });

    it('returns stored voices', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      const result = await storage.getVoices();
      expect(result).toContainEqual(voice);
    });
  });

  describe('addVoice', () => {
    it('adds new voice', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      const voices = await storage.getVoices();
      expect(voices).toHaveLength(1);
      expect(voices[0]).toEqual(voice);
    });

    it('updates existing voice', async () => {
      const voice1 = createMockVoice('voice1');
      const voice2: Voice = { ...voice1, name: 'Updated Voice' };
      
      await storage.addVoice(voice1);
      await storage.addVoice(voice2);
      
      const voices = await storage.getVoices();
      expect(voices).toHaveLength(1);
      expect(voices[0].name).toBe('Updated Voice');
    });

    it('adds multiple voices', async () => {
      await storage.addVoice(createMockVoice('voice1'));
      await storage.addVoice(createMockVoice('voice2'));
      const voices = await storage.getVoices();
      expect(voices).toHaveLength(2);
    });
  });

  describe('removeVoice', () => {
    it('returns true when removing existing voice', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      const result = await storage.removeVoice('voice1');
      expect(result).toBe(true);
    });

    it('returns false when removing non-existent voice', async () => {
      const result = await storage.removeVoice('non-existent');
      expect(result).toBe(false);
    });

    it('removes voice from storage', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      await storage.removeVoice('voice1');
      const voices = await storage.getVoices();
      expect(voices).toHaveLength(0);
    });

    it('clears default voice when removed', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      await storage.setDefaultVoice('voice1');
      await storage.removeVoice('voice1');
      const defaultVoice = await storage.getDefaultVoice();
      expect(defaultVoice).toBeNull();
    });
  });

  describe('getDefaultVoice', () => {
    it('returns null when no default set', async () => {
      const result = await storage.getDefaultVoice();
      expect(result).toBeNull();
    });

    it('returns null when default voice not in list', async () => {
      await storage.addVoice(createMockVoice('voice1'));
      await storage.setDefaultVoice('voice1');
      await storage.removeVoice('voice1');
      const result = await storage.getDefaultVoice();
      expect(result).toBeNull();
    });

    it('returns default voice', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      await storage.setDefaultVoice('voice1');
      const result = await storage.getDefaultVoice();
      expect(result).toEqual(voice);
    });
  });

  describe('setDefaultVoice', () => {
    it('sets default voice', async () => {
      const voice = createMockVoice('voice1');
      await storage.addVoice(voice);
      await storage.setDefaultVoice('voice1');
      const result = await storage.getDefaultVoice();
      expect(result).toEqual(voice);
    });

    it('throws when voice not found', async () => {
      await expect(
        storage.setDefaultVoice('non-existent')
      ).rejects.toThrow('Voice with id "non-existent" not found');
    });
  });
});
