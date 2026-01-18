import { describe, it, expect, beforeEach } from 'vitest';
import type {
  STTRequest,
  STTTranscription,
  ProviderInfo,
  ProviderResult,
} from '@lnflash/voice-services-core';
import { BaseSTTProvider } from '../providers/base.provider';

class TestSTTProvider extends BaseSTTProvider {
  readonly info: ProviderInfo = {
    id: 'test',
    name: 'Test Provider',
    description: 'Test STT provider',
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

  async transcribe(_request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>> {
    this.ensureInitialized();
    return {
      success: true,
      data: {
        text: 'transcribed text',
        confidence: 0.95,
        language: 'en',
      },
    };
  }

  testEnsureInitialized(): void {
    this.ensureInitialized();
  }

  testCreateErrorResult<T>(code: string, message: string): ProviderResult<T> {
    return this.createErrorResult(code, message);
  }
}

describe('BaseSTTProvider', () => {
  let provider: TestSTTProvider;

  beforeEach(() => {
    provider = new TestSTTProvider();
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

  describe('transcribe', () => {
    it('throws when not initialized', async () => {
      const mockAudio = {
        data: new Uint8Array([1, 2, 3]),
        encoding: { format: 'mp3' as const, sampleRate: 44100 as const, channels: 1 as const },
        mimeType: 'audio/mpeg' as const,
      };
      await expect(provider.transcribe({ audio: mockAudio })).rejects.toThrow('Provider not initialized');
    });

    it('returns transcription when initialized', async () => {
      await provider.initialize({});
      const mockAudio = {
        data: new Uint8Array([1, 2, 3]),
        encoding: { format: 'mp3' as const, sampleRate: 44100 as const, channels: 1 as const },
        mimeType: 'audio/mpeg' as const,
      };
      const result = await provider.transcribe({ audio: mockAudio });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.text).toBe('transcribed text');
      }
    });
  });
});
