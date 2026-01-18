import { describe, it, expect, beforeEach } from 'vitest';
import type {
  TTSRequest,
  ProviderInfo,
  ProviderResult,
  AudioData,
  Voice,
} from '@lnflash/voice-services-core';
import { BaseTTSProvider } from '../providers/base.provider';

class TestTTSProvider extends BaseTTSProvider {
  readonly info: ProviderInfo = {
    id: 'test',
    name: 'Test Provider',
    description: 'Test TTS provider',
    capabilities: {
      streaming: false,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en'],
      maxInputSize: 1000,
    },
    tier: 'free',
    qualityRating: 3,
  };

  async speak(_request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>> {
    this.ensureInitialized();
    return {
      success: true,
      data: {
        data: new Uint8Array([1, 2, 3]),
        encoding: { format: 'mp3', sampleRate: 44100, channels: 1 },
        mimeType: 'audio/mpeg',
      },
    };
  }

  async getVoices(): Promise<ProviderResult<readonly Voice[]>> {
    this.ensureInitialized();
    return {
      success: true,
      data: [{ id: 'voice-1', name: 'Test Voice', language: 'en' }],
    };
  }

  testEnsureInitialized(): void {
    this.ensureInitialized();
  }

  testCreateErrorResult<T>(code: string, message: string): ProviderResult<T> {
    return this.createErrorResult(code, message);
  }

  testPrepareText(text: string, maxLength: number): string {
    return this.prepareText(text, maxLength);
  }
}

describe('BaseTTSProvider', () => {
  let provider: TestTTSProvider;

  beforeEach(() => {
    provider = new TestTTSProvider();
  });

  describe('initialize', () => {
    it('initializes with config', async () => {
      await provider.initialize({ apiKey: 'test' });
      expect(provider.isAvailable()).toBe(true);
    });

    it('sets initialized flag', async () => {
      expect(provider.isAvailable()).toBe(false);
      await provider.initialize({});
      expect(provider.isAvailable()).toBe(true);
    });
  });

  describe('isAvailable', () => {
    it('returns false before initialization', () => {
      expect(provider.isAvailable()).toBe(false);
    });

    it('returns true after initialization', async () => {
      await provider.initialize({});
      expect(provider.isAvailable()).toBe(true);
    });
  });

  describe('dispose', () => {
    it('disposes without error', async () => {
      await expect(provider.dispose()).resolves.not.toThrow();
    });

    it('sets initialized to false', async () => {
      await provider.initialize({});
      expect(provider.isAvailable()).toBe(true);
      await provider.dispose();
      expect(provider.isAvailable()).toBe(false);
    });
  });

  describe('ensureInitialized', () => {
    it('throws when not initialized', () => {
      expect(() => provider.testEnsureInitialized()).toThrow('Provider not initialized');
    });

    it('does not throw when initialized', async () => {
      await provider.initialize({});
      expect(() => provider.testEnsureInitialized()).not.toThrow();
    });
  });

  describe('createErrorResult', () => {
    it('creates error result with code and message', () => {
      const result = provider.testCreateErrorResult('TEST_ERROR', 'Test error message');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('TEST_ERROR');
        expect(result.error.message).toBe('Test error message');
      }
    });
  });

  describe('prepareText', () => {
    it('cleans and truncates text', () => {
      const result = provider.testPrepareText('Hello World!', 100);
      expect(result).toBe('Hello World!');
    });

    it('truncates long text', () => {
      const longText = 'a'.repeat(200);
      const result = provider.testPrepareText(longText, 50);
      expect(result.length).toBeLessThanOrEqual(50);
    });
  });

  describe('speak', () => {
    it('throws when not initialized', async () => {
      await expect(provider.speak({ text: 'test' })).rejects.toThrow('Provider not initialized');
    });

    it('returns audio when initialized', async () => {
      await provider.initialize({});
      const result = await provider.speak({ text: 'test' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.mimeType).toBe('audio/mpeg');
      }
    });
  });

  describe('getVoices', () => {
    it('throws when not initialized', async () => {
      await expect(provider.getVoices()).rejects.toThrow('Provider not initialized');
    });

    it('returns voices when initialized', async () => {
      await provider.initialize({});
      const result = await provider.getVoices();
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(1);
      }
    });
  });
});
