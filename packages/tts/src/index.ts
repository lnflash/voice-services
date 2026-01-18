export { ElevenLabsProvider } from './providers/elevenlabs.provider';
export { BrowserNativeProvider } from './providers/browser-native.provider';
export { BaseTTSProvider } from './providers/base.provider';

export {
  TTSFactory,
  TTSWithFallback,
  createTTSProvider,
  createTTSWithFallback,
} from './factory';
export type { TTSWithFallbackConfig } from './factory';

export { cleanTextForTTS, truncateText, estimateSpeechDuration } from './utils/text-cleaner';

export type {
  ITTSProvider,
  TTSRequest,
  TTSStreamRequest,
  TTSProviderFactory,
  TTSProviderId,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AudioData,
  Voice,
} from '@lnflash/voice-services-core';
