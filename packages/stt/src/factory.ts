import type {
  ISTTProvider,
  STTProviderFactory,
  STTProviderId,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  STTRequest,
  STTTranscription,
} from '@lnflash/voice-services-core';
import { createError, isSuccess } from '@lnflash/voice-services-core';
import { WhisperProvider } from './providers/whisper.provider';
import { BrowserNativeSTTProvider } from './providers/browser-native.provider';

type ProviderConstructor = new () => ISTTProvider;

const PROVIDER_REGISTRY: Readonly<Record<STTProviderId, ProviderConstructor | undefined>> = {
  whisper: WhisperProvider,
  'browser-native': BrowserNativeSTTProvider,
  'google-cloud': undefined,
} as const;

const AVAILABLE_PROVIDERS: readonly ProviderInfo[] = [
  {
    id: 'whisper',
    name: 'OpenAI Whisper',
    description: 'High-accuracy speech recognition',
    website: 'https://openai.com/whisper',
    capabilities: {
      streaming: false,
      realtime: false,
      browser: false,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 25 * 1024 * 1024,
    },
    tier: 'paid',
    qualityRating: 5,
  },
  {
    id: 'browser-native',
    name: 'Browser Native STT',
    description: 'Free built-in browser speech recognition',
    capabilities: {
      streaming: false,
      realtime: true,
      browser: true,
      nodejs: false,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 0,
    },
    tier: 'free',
    qualityRating: 2,
  },
] as const;

export class STTFactory implements STTProviderFactory {
  create(providerId: STTProviderId, config: Readonly<ProviderConfig>): ISTTProvider {
    const ProviderClass = PROVIDER_REGISTRY[providerId];

    if (ProviderClass === undefined) {
      throw new Error('Unknown or unimplemented STT provider: ' + providerId);
    }

    const provider = new ProviderClass();
    void provider.initialize(config);

    return provider;
  }

  getAvailableProviders(): readonly ProviderInfo[] {
    return AVAILABLE_PROVIDERS;
  }
}

export interface STTWithFallbackConfig {
  providers: ReadonlyArray<{
    id: STTProviderId;
    config: ProviderConfig;
  }>;
  readonly [key: string]: unknown;
}

export class STTWithFallback implements ISTTProvider {
  readonly info: ProviderInfo = {
    id: 'whisper',
    name: 'STT with Fallback',
    description: 'Cascading STT providers with automatic fallback',
    capabilities: {
      streaming: false,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
      maxInputSize: 25 * 1024 * 1024,
    },
    tier: 'paid',
    qualityRating: 5,
  };

  private providers: ISTTProvider[] = [];
  private factory = new STTFactory();
  private initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    const fallbackConfig = config.options as STTWithFallbackConfig | undefined;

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
      throw new Error('No STT providers could be initialized');
    }

    this.initialized = true;
  }

  async transcribe(request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>> {
    if (!this.initialized || this.providers.length === 0) {
      return createError({ code: 'NOT_INITIALIZED', message: 'STT not initialized' });
    }

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      const result = await provider.transcribe(request);
      if (isSuccess(result)) {
        return result;
      }
    }

    return createError({ code: 'ALL_PROVIDERS_FAILED', message: 'All STT providers failed' });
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

export function createSTTProvider(
  providerId: STTProviderId,
  config: Readonly<ProviderConfig>
): ISTTProvider {
  const factory = new STTFactory();
  return factory.create(providerId, config);
}

export function createSTTWithFallback(
  providerConfigs: ReadonlyArray<{ id: STTProviderId; config: ProviderConfig }>
): STTWithFallback {
  const stt = new STTWithFallback();
  void stt.initialize({
    options: { providers: providerConfigs } as STTWithFallbackConfig,
  });
  return stt;
}
