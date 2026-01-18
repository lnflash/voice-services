export type {
  ITTSProvider,
  ISTTProvider,
  IAIProvider,
  IStorageAdapter,
  ProviderResult,
  ProviderConfig,
  ProviderInfo,
  ProviderError,
  AudioData,
  TTSRequest,
  STTRequest,
  STTTranscription,
  AIRequest,
  AIResponse,
  Voice,
  TTSProviderId,
  STTProviderId,
  AIProviderId,
  Temperature,
  MaxTokens,
  Confidence,
} from '@lnflash/voice-services-core';

export { isSuccess, isError, createSuccess, createError } from '@lnflash/voice-services-core';

export {
  TTSFactory,
  TTSWithFallback,
  createTTSProvider,
  createTTSWithFallback,
  ElevenLabsProvider,
  BrowserNativeProvider,
} from '@lnflash/voice-services-tts';

export {
  STTFactory,
  STTWithFallback,
  createSTTProvider,
  createSTTWithFallback,
  WhisperProvider,
  BrowserNativeSTTProvider,
} from '@lnflash/voice-services-stt';

export {
  AIFactory,
  AIWithFallback,
  createAIProvider,
  createAIWithFallback,
  ClaudeProvider,
  GeminiProvider,
  OpenAIProvider,
  XAIProvider,
} from '@lnflash/voice-services-ai';

export {
  StorageFactory,
  MemoryStorageAdapter,
  LocalStorageAdapter,
  IndexedDBAdapter,
  VoiceStorage,
} from '@lnflash/voice-services-storage';
export type { StorageAdapterId, StorageFactoryConfig } from '@lnflash/voice-services-storage';

export { VoiceService, createVoiceService, createInitializedVoiceService } from './service';
export type {
  VoiceServiceOptions,
  VoiceServiceConfig,
  TTSServiceConfig,
  STTServiceConfig,
  AIServiceConfig,
  StorageServiceConfig,
  FallbackConfig,
} from './types';

export {
  ConversationOrchestrator,
  createConversationOrchestrator,
} from './orchestrator';
export type {
  ConversationMessage,
  ConversationState,
  OrchestratorConfig,
  ProcessVoiceResult,
} from './orchestrator';
