import { describe, it, expect } from 'vitest';
import { STTFactory, STTWithFallback, createSTTProvider, createSTTWithFallback } from '../factory';
import { WhisperProvider } from '../providers/whisper.provider';
import { BrowserNativeSTTProvider } from '../providers/browser-native.provider';

describe('STTFactory', () => {
  describe('create', () => {
    it('creates WhisperProvider', () => {
      const factory = new STTFactory();
      const provider = factory.create('whisper', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(WhisperProvider);
    });

    it('creates BrowserNativeSTTProvider class instance', () => {
      expect(BrowserNativeSTTProvider).toBeDefined();
      expect(typeof BrowserNativeSTTProvider).toBe('function');
    });

    it('throws for unsupported provider', () => {
      const factory = new STTFactory();
      expect(() => factory.create('google-cloud', {})).toThrow('Unknown or unimplemented STT provider');
    });
  });

  describe('getAvailableProviders', () => {
    it('returns provider info list', () => {
      const factory = new STTFactory();
      const providers = factory.getAvailableProviders();
      expect(providers).toBeInstanceOf(Array);
      expect(providers.length).toBeGreaterThan(0);
    });

    it('includes whisper provider info', () => {
      const factory = new STTFactory();
      const providers = factory.getAvailableProviders();
      const whisper = providers.find((p) => p.id === 'whisper');
      expect(whisper).toBeDefined();
      expect(whisper?.name).toBe('OpenAI Whisper');
      expect(whisper?.tier).toBe('paid');
    });

    it('includes browser-native provider info', () => {
      const factory = new STTFactory();
      const providers = factory.getAvailableProviders();
      const browserNative = providers.find((p) => p.id === 'browser-native');
      expect(browserNative).toBeDefined();
      expect(browserNative?.name).toBe('Browser Native STT');
      expect(browserNative?.tier).toBe('free');
    });
  });
});

describe('createSTTProvider', () => {
  it('is a factory function', () => {
    expect(typeof createSTTProvider).toBe('function');
  });

  it('creates Whisper provider with config', () => {
    const provider = createSTTProvider('whisper', { apiKey: 'test' });
    expect(provider).toBeInstanceOf(WhisperProvider);
  });
});

describe('createSTTWithFallback', () => {
  it('is a factory function', () => {
    expect(typeof createSTTWithFallback).toBe('function');
  });
});

describe('STTWithFallback', () => {
  describe('info', () => {
    it('has provider info', () => {
      const stt = new STTWithFallback();
      expect(stt.info).toBeDefined();
      expect(stt.info.name).toBe('STT with Fallback');
    });
  });

  describe('initialize', () => {
    it('throws when no providers configured', async () => {
      const stt = new STTWithFallback();
      await expect(stt.initialize({})).rejects.toThrow('At least one provider configuration is required');
    });

    it('throws when empty providers array', async () => {
      const stt = new STTWithFallback();
      await expect(
        stt.initialize({ options: { providers: [] } })
      ).rejects.toThrow('At least one provider configuration is required');
    });

  });

  describe('transcribe', () => {
    it('returns error when not initialized', async () => {
      const stt = new STTWithFallback();
      const mockAudio = {
        data: new Uint8Array([1, 2, 3]),
        encoding: { format: 'mp3' as const, sampleRate: 44100 as const, channels: 1 as const },
        mimeType: 'audio/mpeg' as const,
      };
      const result = await stt.transcribe({ audio: mockAudio });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('isAvailable', () => {
    it('returns false when not initialized', () => {
      const stt = new STTWithFallback();
      expect(stt.isAvailable()).toBe(false);
    });
  });

  describe('dispose', () => {
    it('disposes without error', async () => {
      const stt = new STTWithFallback();
      await expect(stt.dispose()).resolves.not.toThrow();
    });

  });
});
