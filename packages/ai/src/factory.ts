import type {
  IAIProvider,
  AIProviderFactory,
  AIProviderId,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AIRequest,
  AIResponse,
} from '@lnflash/voice-services-core';
import { createError, isSuccess } from '@lnflash/voice-services-core';
import { ClaudeProvider } from './providers/claude.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { OpenAIProvider } from './providers/openai.provider';
import { XAIProvider } from './providers/xai.provider';

type ProviderConstructor = new () => IAIProvider;

const PROVIDER_REGISTRY: Readonly<Record<AIProviderId, ProviderConstructor>> = {
  claude: ClaudeProvider,
  gemini: GeminiProvider,
  openai: OpenAIProvider,
  xai: XAIProvider,
} as const;

const AVAILABLE_PROVIDERS: readonly ProviderInfo[] = [
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    description: 'Advanced AI with strong reasoning and safety',
    website: 'https://anthropic.com',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: false,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 200000,
    },
    tier: 'paid',
    qualityRating: 5,
  },
  {
    id: 'gemini',
    name: 'Gemini (Google)',
    description: 'Google\'s multimodal AI model',
    website: 'https://deepmind.google/technologies/gemini/',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 1000000,
    },
    tier: 'freemium',
    qualityRating: 5,
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT)',
    description: 'GPT-4 and GPT-3.5 models',
    website: 'https://openai.com',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: false,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 128000,
    },
    tier: 'paid',
    qualityRating: 5,
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    description: 'Grok AI with real-time knowledge',
    website: 'https://x.ai',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: false,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 128000,
    },
    tier: 'paid',
    qualityRating: 4,
  },
] as const;

export class AIFactory implements AIProviderFactory {
  create(providerId: AIProviderId, config: Readonly<ProviderConfig>): IAIProvider {
    const ProviderClass = PROVIDER_REGISTRY[providerId];

    if (ProviderClass === undefined) {
      throw new Error('Unknown AI provider: ' + providerId);
    }

    const provider = new ProviderClass();
    void provider.initialize(config);

    return provider;
  }

  getAvailableProviders(): readonly ProviderInfo[] {
    return AVAILABLE_PROVIDERS;
  }

  supportsStreaming(providerId: AIProviderId): boolean {
    const info = AVAILABLE_PROVIDERS.find((p) => p.id === providerId);
    return info?.capabilities.streaming ?? false;
  }
}

export interface AIWithFallbackConfig {
  providers: ReadonlyArray<{
    id: AIProviderId;
    config: ProviderConfig;
  }>;
  readonly [key: string]: unknown;
}

export class AIWithFallback implements IAIProvider {
  readonly info: ProviderInfo = {
    id: 'claude',
    name: 'AI with Fallback',
    description: 'Cascading AI providers with automatic fallback',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
      maxInputSize: 128000,
    },
    tier: 'paid',
    qualityRating: 5,
  };

  private providers: IAIProvider[] = [];
  private readonly factory = new AIFactory();
  private initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    const fallbackConfig = config.options as AIWithFallbackConfig | undefined;

    if (fallbackConfig?.providers === undefined || fallbackConfig.providers.length === 0) {
      throw new Error('At least one provider configuration is required');
    }

    for (const providerConfig of fallbackConfig.providers) {
      try {
        const provider = this.factory.create(providerConfig.id, providerConfig.config);
        await provider.initialize(providerConfig.config);
        this.providers.push(provider);
      } catch {
        continue;
      }
    }

    if (this.providers.length === 0) {
      throw new Error('No AI providers could be initialized');
    }

    this.initialized = true;
  }

  async chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    if (!this.initialized || this.providers.length === 0) {
      return createError({ code: 'NOT_INITIALIZED', message: 'AI not initialized' });
    }

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      const result = await provider.chat(request);
      if (isSuccess(result)) {
        return result;
      }
    }

    return createError({ code: 'ALL_PROVIDERS_FAILED', message: 'All AI providers failed' });
  }

  isAvailable(): boolean {
    return this.initialized && this.providers.some((p) => p.isAvailable());
  }

  async dispose(): Promise<void> {
    await Promise.all(this.providers.map((p) => p.dispose()));
    this.providers = [];
    this.initialized = false;
  }
}

export function createAIProvider(
  providerId: AIProviderId,
  config: Readonly<ProviderConfig>
): IAIProvider {
  const factory = new AIFactory();
  return factory.create(providerId, config);
}

export function createAIWithFallback(
  providerConfigs: ReadonlyArray<{ id: AIProviderId; config: ProviderConfig }>
): AIWithFallback {
  const ai = new AIWithFallback();
  void ai.initialize({
    options: { providers: providerConfigs } as AIWithFallbackConfig,
  });
  return ai;
}
