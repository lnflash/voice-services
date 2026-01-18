export { WhisperProvider } from './providers/whisper.provider';
export { BrowserNativeSTTProvider } from './providers/browser-native.provider';
export { BaseSTTProvider } from './providers/base.provider';

export {
  STTFactory,
  STTWithFallback,
  createSTTProvider,
  createSTTWithFallback,
} from './factory';
export type { STTWithFallbackConfig } from './factory';

export type {
  ISTTProvider,
  STTRequest,
  STTRealtimeRequest,
  STTRealtimeCallbacks,
  STTTranscription,
  TranscribedWord,
  RealtimeTranscriptionSession,
  STTProviderFactory,
  STTProviderId,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AudioData,
  Confidence,
} from '@lnflash/voice-services-core';

export { createConfidence } from '@lnflash/voice-services-core';
