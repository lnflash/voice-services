import type {
  TTSProviderId,
  STTProviderId,
  AIProviderId,
  ProviderConfig,
  Temperature,
  MaxTokens,
} from '@lnflash/voice-services-core';
import type { StorageAdapterId } from '@lnflash/voice-services-storage';

export interface TTSServiceConfig extends ProviderConfig {
  readonly provider: TTSProviderId;
  readonly voiceId?: string;
  readonly modelId?: string;
}

export interface STTServiceConfig extends ProviderConfig {
  readonly provider: STTProviderId;
  readonly language?: string;
  readonly modelId?: string;
}

export interface AIServiceConfig extends ProviderConfig {
  readonly provider: AIProviderId;
  readonly modelId?: string;
  readonly temperature?: Temperature;
  readonly maxTokens?: MaxTokens;
  readonly systemPrompt?: string;
}

export interface StorageServiceConfig {
  readonly adapter: StorageAdapterId;
  readonly prefix?: string;
  readonly dbName?: string;
  readonly storeName?: string;
}

export interface FallbackConfig {
  readonly enabled: boolean;
  readonly providers: readonly string[];
}

export interface VoiceServiceConfig {
  readonly tts: TTSServiceConfig;
  readonly stt: STTServiceConfig;
  readonly ai: AIServiceConfig;
  readonly storage?: StorageServiceConfig;
  readonly ttsFallback?: FallbackConfig;
  readonly sttFallback?: FallbackConfig;
  readonly aiFallback?: FallbackConfig;
}

export interface VoiceServiceOptions {
  readonly tts?: TTSProviderId;
  readonly stt?: STTProviderId;
  readonly ai?: AIProviderId;
  readonly storage?: StorageAdapterId;
  readonly apiKeys?: Readonly<{
    elevenlabs?: string;
    openai?: string;
    anthropic?: string;
    google?: string;
    xai?: string;
  }>;
  readonly ttsVoiceId?: string;
  readonly ttsModelId?: string;
  readonly sttLanguage?: string;
  readonly sttModelId?: string;
  readonly aiModelId?: string;
  readonly aiTemperature?: Temperature;
  readonly aiMaxTokens?: MaxTokens;
  readonly aiSystemPrompt?: string;
}
