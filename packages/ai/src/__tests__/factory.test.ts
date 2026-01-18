import { describe, it, expect } from 'vitest';
import { AIFactory, AIWithFallback, createAIProvider, createAIWithFallback } from '../factory';
import { ClaudeProvider } from '../providers/claude.provider';
import { GeminiProvider } from '../providers/gemini.provider';
import { OpenAIProvider } from '../providers/openai.provider';
import { XAIProvider } from '../providers/xai.provider';

describe('AIFactory', () => {
  describe('create', () => {
    it('creates ClaudeProvider', () => {
      const factory = new AIFactory();
      const provider = factory.create('claude', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(ClaudeProvider);
    });

    it('creates GeminiProvider', () => {
      const factory = new AIFactory();
      const provider = factory.create('gemini', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(GeminiProvider);
    });

    it('creates OpenAIProvider', () => {
      const factory = new AIFactory();
      const provider = factory.create('openai', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(OpenAIProvider);
    });

    it('creates XAIProvider', () => {
      const factory = new AIFactory();
      const provider = factory.create('xai', { apiKey: 'test-key' });
      expect(provider).toBeInstanceOf(XAIProvider);
    });
  });

  describe('getAvailableProviders', () => {
    it('returns provider info list', () => {
      const factory = new AIFactory();
      const providers = factory.getAvailableProviders();
      expect(providers).toBeInstanceOf(Array);
      expect(providers.length).toBe(4);
    });

    it('includes claude provider info', () => {
      const factory = new AIFactory();
      const providers = factory.getAvailableProviders();
      const claude = providers.find((p) => p.id === 'claude');
      expect(claude).toBeDefined();
      expect(claude?.name).toBe('Claude (Anthropic)');
      expect(claude?.tier).toBe('paid');
    });

    it('includes gemini provider info', () => {
      const factory = new AIFactory();
      const providers = factory.getAvailableProviders();
      const gemini = providers.find((p) => p.id === 'gemini');
      expect(gemini).toBeDefined();
      expect(gemini?.name).toBe('Gemini (Google)');
      expect(gemini?.tier).toBe('freemium');
    });

    it('includes openai provider info', () => {
      const factory = new AIFactory();
      const providers = factory.getAvailableProviders();
      const openai = providers.find((p) => p.id === 'openai');
      expect(openai).toBeDefined();
      expect(openai?.name).toBe('OpenAI (GPT)');
    });

    it('includes xai provider info', () => {
      const factory = new AIFactory();
      const providers = factory.getAvailableProviders();
      const xai = providers.find((p) => p.id === 'xai');
      expect(xai).toBeDefined();
      expect(xai?.name).toBe('xAI (Grok)');
    });
  });

  describe('supportsStreaming', () => {
    it('returns true for claude', () => {
      const factory = new AIFactory();
      expect(factory.supportsStreaming('claude')).toBe(true);
    });

    it('returns true for gemini', () => {
      const factory = new AIFactory();
      expect(factory.supportsStreaming('gemini')).toBe(true);
    });

    it('returns true for openai', () => {
      const factory = new AIFactory();
      expect(factory.supportsStreaming('openai')).toBe(true);
    });

    it('returns true for xai', () => {
      const factory = new AIFactory();
      expect(factory.supportsStreaming('xai')).toBe(true);
    });
  });
});

describe('createAIProvider', () => {
  it('creates an AI provider', () => {
    const provider = createAIProvider('claude', { apiKey: 'test' });
    expect(provider).toBeInstanceOf(ClaudeProvider);
  });

  it('creates Gemini provider', () => {
    const provider = createAIProvider('gemini', { apiKey: 'test' });
    expect(provider).toBeInstanceOf(GeminiProvider);
  });
});

describe('createAIWithFallback', () => {
  it('creates AIWithFallback instance', () => {
    const ai = createAIWithFallback([
      { id: 'claude', config: { apiKey: 'test' } },
    ]);
    expect(ai).toBeInstanceOf(AIWithFallback);
  });
});

describe('AIWithFallback', () => {
  describe('info', () => {
    it('has provider info', () => {
      const ai = new AIWithFallback();
      expect(ai.info).toBeDefined();
      expect(ai.info.name).toBe('AI with Fallback');
    });
  });

  describe('initialize', () => {
    it('throws when no providers configured', async () => {
      const ai = new AIWithFallback();
      await expect(ai.initialize({})).rejects.toThrow('At least one provider configuration is required');
    });

    it('throws when empty providers array', async () => {
      const ai = new AIWithFallback();
      await expect(
        ai.initialize({ options: { providers: [] } })
      ).rejects.toThrow('At least one provider configuration is required');
    });
  });

  describe('chat', () => {
    it('returns error when not initialized', async () => {
      const ai = new AIWithFallback();
      const result = await ai.chat({ 
        messages: [{ role: 'user', content: 'test' }] 
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('isAvailable', () => {
    it('returns false when not initialized', () => {
      const ai = new AIWithFallback();
      expect(ai.isAvailable()).toBe(false);
    });
  });

  describe('dispose', () => {
    it('disposes without error', async () => {
      const ai = new AIWithFallback();
      await expect(ai.dispose()).resolves.not.toThrow();
    });
  });
});
