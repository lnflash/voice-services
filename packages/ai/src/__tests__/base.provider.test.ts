import { describe, it, expect, beforeEach } from 'vitest';
import type {
  AIRequest,
  AIResponse,
  ProviderInfo,
  ProviderResult,
} from '@lnflash/voice-services-core';
import { BaseAIProvider } from '../providers/base.provider';

class TestAIProvider extends BaseAIProvider {
  readonly info: ProviderInfo = {
    id: 'test',
    name: 'Test Provider',
    description: 'Test AI provider',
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

  async chat(_request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    this.ensureInitialized();
    return {
      success: true,
      data: {
        content: 'test response',
        finishReason: 'stop',
        usage: { inputTokens: 10, outputTokens: 5 },
        model: 'test-model',
      },
    };
  }

  testEnsureInitialized(): void {
    this.ensureInitialized();
  }

  testCreateErrorResult<T>(code: string, message: string): ProviderResult<T> {
    return this.createErrorResult(code, message);
  }

  testBuildSystemPrompt(prompt?: string): string {
    return this.buildSystemPrompt(prompt);
  }
}

describe('BaseAIProvider', () => {
  let provider: TestAIProvider;

  beforeEach(() => {
    provider = new TestAIProvider();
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

  describe('buildSystemPrompt', () => {
    it('returns provided prompt', () => {
      const prompt = provider.testBuildSystemPrompt('Custom prompt');
      expect(prompt).toBe('Custom prompt');
    });

    it('returns default prompt when undefined', () => {
      const prompt = provider.testBuildSystemPrompt(undefined);
      expect(prompt).toBe('You are a helpful AI assistant.');
    });

    it('returns default prompt when not provided', () => {
      const prompt = provider.testBuildSystemPrompt();
      expect(prompt).toBe('You are a helpful AI assistant.');
    });
  });

  describe('chat', () => {
    it('throws when not initialized', async () => {
      await expect(provider.chat({ messages: [] })).rejects.toThrow('Provider not initialized');
    });

    it('returns response when initialized', async () => {
      await provider.initialize({});
      const result = await provider.chat({ messages: [] });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.content).toBe('test response');
      }
    });
  });
});
