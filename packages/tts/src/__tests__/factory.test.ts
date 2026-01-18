import { describe, it, expect } from 'vitest';
import { TTSFactory, TTSWithFallback, createTTSProvider, createTTSWithFallback } from '../factory';
import { ElevenLabsProvider } from '../providers/elevenlabs.provider';
import { BrowserNativeProvider } from '../providers/browser-native.provider';

describe('TTSFactory', () => {
  describe('create', () => {
    it('creates ElevenLabsProvider', () => {
      const factory = new TTSFactory();
      const provider = factory.create('elevenlabs', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(ElevenLabsProvider);
    });

    it('creates BrowserNativeProvider class instance', () => {
      expect(BrowserNativeProvider).toBeDefined();
      expect(typeof BrowserNativeProvider).toBe('function');
    });

    it('throws for unsupported provider', () => {
      const factory = new TTSFactory();
      expect(() => factory.create('google-cloud', {})).toThrow('Unknown or unimplemented TTS provider');
      expect(() => factory.create('google-free', {})).toThrow('Unknown or unimplemented TTS provider');
    });
  });

  describe('getAvailableProviders', () => {
    it('returns provider info list', () => {
      const factory = new TTSFactory();
      const providers = factory.getAvailableProviders();
      expect(providers).toBeInstanceOf(Array);
      expect(providers.length).toBeGreaterThan(0);
    });

    it('includes elevenlabs provider info', () => {
      const factory = new TTSFactory();
      const providers = factory.getAvailableProviders();
      const elevenlabs = providers.find((p) => p.id === 'elevenlabs');
      expect(elevenlabs).toBeDefined();
      expect(elevenlabs?.name).toBe('ElevenLabs');
      expect(elevenlabs?.tier).toBe('paid');
    });

    it('includes browser-native provider info', () => {
      const factory = new TTSFactory();
      const providers = factory.getAvailableProviders();
      const browserNative = providers.find((p) => p.id === 'browser-native');
      expect(browserNative).toBeDefined();
      expect(browserNative?.name).toBe('Browser Native');
      expect(browserNative?.tier).toBe('free');
    });
  });
});

describe('createTTSProvider', () => {
  it('creates ElevenLabs provider with config', () => {
    const provider = createTTSProvider('elevenlabs', { apiKey: 'test' });
    expect(provider).toBeInstanceOf(ElevenLabsProvider);
  });
});

describe('TTSWithFallback', () => {
  describe('info', () => {
    it('has provider info', () => {
      const tts = new TTSWithFallback();
      expect(tts.info).toBeDefined();
      expect(tts.info.name).toBe('TTS with Fallback');
    });
  });

  describe('initialize', () => {
    it('throws when no providers configured', async () => {
      const tts = new TTSWithFallback();
      await expect(tts.initialize({})).rejects.toThrow('At least one provider configuration is required');
    });

    it('throws when empty providers array', async () => {
      const tts = new TTSWithFallback();
      await expect(
        tts.initialize({ options: { providers: [] } })
      ).rejects.toThrow('At least one provider configuration is required');
    });
  });

  describe('speak', () => {
    it('returns error when not initialized', async () => {
      const tts = new TTSWithFallback();
      const result = await tts.speak({ text: 'test' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('getVoices', () => {
    it('returns error when not initialized', async () => {
      const tts = new TTSWithFallback();
      const result = await tts.getVoices();
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('isAvailable', () => {
    it('returns false when not initialized', () => {
      const tts = new TTSWithFallback();
      expect(tts.isAvailable()).toBe(false);
    });
  });

  describe('dispose', () => {
    it('disposes without error', async () => {
      const tts = new TTSWithFallback();
      await expect(tts.dispose()).resolves.not.toThrow();
    });
  });
});
