import type {
  ITTSProvider,
  TTSProviderFactory,
  TTSProviderId,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AudioData,
  TTSRequest,
} from '@lnflash/voice-services-core';
import { createError, isSuccess } from '@lnflash/voice-services-core';
import { ElevenLabsProvider } from './providers/elevenlabs.provider';
import { BrowserNativeProvider } from './providers/browser-native.provider';

type ProviderConstructor = new () => ITTSProvider;

const PROVIDER_REGISTRY: Readonly<Record<TTSProviderId, ProviderConstructor | undefined>> = {
  elevenlabs: ElevenLabsProvider,
  'browser-native': BrowserNativeProvider,
  'google-cloud': undefined,
  'google-free': undefined,
} as const;

const AVAILABLE_PROVIDERS: readonly ProviderInfo[] = [
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    description: 'Ultra-realistic AI voices',
    website: 'https://elevenlabs.io',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'hi', 'ar', 'zh', 'ja', 'ko'],
      maxInputSize: 5000,
    },
    tier: 'paid',
    qualityRating: 5,
  },
  {
    id: 'browser-native',
    name: 'Browser Native',
    description: 'Free built-in browser TTS',
    capabilities: {
      streaming: false,
      realtime: true,
      browser: true,
      nodejs: false,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
      maxInputSize: 32767,
    },
    tier: 'free',
    qualityRating: 2,
  },
] as const;

export class TTSFactory implements TTSProviderFactory {
  create(providerId: TTSProviderId, config: Readonly<ProviderConfig>): ITTSProvider {
    const ProviderClass = PROVIDER_REGISTRY[providerId];

    if (ProviderClass === undefined) {
      throw new Error('Unknown or unimplemented TTS provider: ' + providerId);
    }

    const provider = new ProviderClass();
    void provider.initialize(config);

    return provider;
  }

  getAvailableProviders(): readonly ProviderInfo[] {
    return AVAILABLE_PROVIDERS;
  }
}

export interface TTSWithFallbackConfig {
  providers: ReadonlyArray<{
    id: TTSProviderId;
    config: ProviderConfig;
  }>;
  readonly [key: string]: unknown;
}

export class TTSWithFallback implements ITTSProvider {
  readonly info: ProviderInfo = {
    id: 'elevenlabs',
    name: 'TTS with Fallback',
    description: 'Cascading TTS providers with automatic fallback',
    capabilities: {
      streaming: true,
      realtime: false,
      browser: true,
      nodejs: true,
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
      maxInputSize: 5000,
    },
    tier: 'paid',
    qualityRating: 5,
  };

  private providers: ITTSProvider[] = [];
  private factory = new TTSFactory();
  private initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    const fallbackConfig = config.options as TTSWithFallbackConfig | undefined;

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
      throw new Error('No TTS providers could be initialized');
    }

    this.initialized = true;
  }

  async speak(request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>> {
    if (!this.initialized || this.providers.length === 0) {
      return createError({ code: 'NOT_INITIALIZED', message: 'TTS not initialized' });
    }

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      const result = await provider.speak(request);
      if (isSuccess(result)) {
        return result;
      }
    }

    return createError({ code: 'ALL_PROVIDERS_FAILED', message: 'All TTS providers failed' });
  }

  async getVoices(): Promise<ProviderResult<readonly import('@lnflash/voice-services-core').Voice[]>> {
    if (!this.initialized || this.providers.length === 0) {
      return createError({ code: 'NOT_INITIALIZED', message: 'TTS not initialized' });
    }

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      const result = await provider.getVoices();
      if (isSuccess(result)) {
        return result;
      }
    }

    return createError({ code: 'ALL_PROVIDERS_FAILED', message: 'Failed to fetch voices' });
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

export function createTTSProvider(
  providerId: TTSProviderId,
  config: Readonly<ProviderConfig>
): ITTSProvider {
  const factory = new TTSFactory();
  return factory.create(providerId, config);
}

export function createTTSWithFallback(
  providerConfigs: ReadonlyArray<{ id: TTSProviderId; config: ProviderConfig }>
): TTSWithFallback {
  const tts = new TTSWithFallback();
  void tts.initialize({
    options: { providers: providerConfigs } as TTSWithFallbackConfig,
  });
  return tts;
}
