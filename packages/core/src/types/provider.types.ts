export type TTSProviderId = 'elevenlabs' | 'google-cloud' | 'google-free' | 'browser-native';

export type STTProviderId = 'whisper' | 'google-cloud' | 'browser-native';

export type AIProviderId = 'claude' | 'gemini' | 'openai' | 'xai';

export type ProviderId = TTSProviderId | STTProviderId | AIProviderId;

export type ProviderTier = 'free' | 'freemium' | 'paid';

export type QualityRating = 1 | 2 | 3 | 4 | 5;

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  options?: Readonly<Record<string, unknown>>;
}

export interface ProviderStatus {
  provider: ProviderId;
  available: boolean;
  configured: boolean;
  lastSuccessAt?: Date;
  lastError?: string;
  avgResponseTimeMs?: number;
}

export interface ProviderCapabilities {
  streaming: boolean;
  realtime: boolean;
  browser: boolean;
  nodejs: boolean;
  languages: readonly string[];
  maxInputSize: number;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  description: string;
  website?: string;
  capabilities: ProviderCapabilities;
  tier: ProviderTier;
  qualityRating: QualityRating;
}

export interface ProviderError {
  code: string;
  message: string;
  details?: Readonly<Record<string, unknown>>;
}

export interface ProviderMetadata {
  provider: ProviderId;
  durationMs: number;
  cached?: boolean;
}

export type ProviderResult<T> =
  | { success: true; data: T; metadata?: ProviderMetadata }
  | { success: false; error: ProviderError; metadata?: ProviderMetadata };

export function isSuccess<T>(result: Readonly<ProviderResult<T>>): result is { success: true; data: T; metadata?: ProviderMetadata } {
  return result.success;
}

export function isError<T>(result: Readonly<ProviderResult<T>>): result is { success: false; error: ProviderError; metadata?: ProviderMetadata } {
  return !result.success;
}

export function createSuccess<T>(data: T, metadata?: Readonly<ProviderMetadata>): ProviderResult<T> {
  if (metadata !== undefined) {
    return { success: true, data, metadata };
  }
  return { success: true, data };
}

export function createError<T>(error: Readonly<ProviderError>, metadata?: Readonly<ProviderMetadata>): ProviderResult<T> {
  if (metadata !== undefined) {
    return { success: false, error, metadata };
  }
  return { success: false, error };
}
