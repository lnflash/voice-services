import type {
  ITTSProvider,
  ISTTProvider,
  IAIProvider,
  IStorageAdapter,
  ProviderResult,
  AudioData,
  TTSRequest,
  STTRequest,
  STTTranscription,
  AIRequest,
  AIResponse,
  ProviderConfig,
} from '@lnflash/voice-services-core';
import { createError, isSuccess } from '@lnflash/voice-services-core';
import { TTSFactory } from '@lnflash/voice-services-tts';
import { STTFactory } from '@lnflash/voice-services-stt';
import { AIFactory } from '@lnflash/voice-services-ai';
import { StorageFactory } from '@lnflash/voice-services-storage';
import type { VoiceServiceOptions } from '../types/config.types';

export class VoiceService {
  private ttsProvider: ITTSProvider | null = null;
  private sttProvider: ISTTProvider | null = null;
  private aiProvider: IAIProvider | null = null;
  private storageAdapter: IStorageAdapter | null = null;
  private initialized = false;

  constructor(private readonly options: Readonly<VoiceServiceOptions> = {}) {}

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    await this.initializeTTS();
    await this.initializeSTT();
    await this.initializeAI();
    this.initializeStorage();

    this.initialized = true;
  }

  private async initializeTTS(): Promise<void> {
    const providerId = this.options.tts ?? 'browser-native';
    const factory = new TTSFactory();

    const apiKey = this.options.apiKeys?.elevenlabs;
    const config: ProviderConfig = apiKey !== undefined
      ? {
          apiKey,
          options: {
            voiceId: this.options.ttsVoiceId,
            modelId: this.options.ttsModelId,
          },
        }
      : {
          options: {
            voiceId: this.options.ttsVoiceId,
            modelId: this.options.ttsModelId,
          },
        };

    this.ttsProvider = factory.create(providerId, config);
    await this.ttsProvider.initialize(config);
  }

  private async initializeSTT(): Promise<void> {
    const providerId = this.options.stt ?? 'browser-native';
    const factory = new STTFactory();

    const apiKey = providerId === 'whisper' ? this.options.apiKeys?.openai : undefined;

    const config: ProviderConfig = apiKey !== undefined
      ? {
          apiKey,
          options: {
            language: this.options.sttLanguage,
            modelId: this.options.sttModelId,
          },
        }
      : {
          options: {
            language: this.options.sttLanguage,
            modelId: this.options.sttModelId,
          },
        };

    this.sttProvider = factory.create(providerId, config);
    await this.sttProvider.initialize(config);
  }

  private async initializeAI(): Promise<void> {
    const providerId = this.options.ai ?? 'gemini';
    const factory = new AIFactory();

    let apiKey: string | undefined;
    switch (providerId) {
      case 'claude':
        apiKey = this.options.apiKeys?.anthropic;
        break;
      case 'gemini':
        apiKey = this.options.apiKeys?.google;
        break;
      case 'openai':
        apiKey = this.options.apiKeys?.openai;
        break;
      case 'xai':
        apiKey = this.options.apiKeys?.xai;
        break;
    }

    const config: ProviderConfig = apiKey !== undefined
      ? {
          apiKey,
          options: {
            modelId: this.options.aiModelId,
            temperature: this.options.aiTemperature,
            maxTokens: this.options.aiMaxTokens,
            systemPrompt: this.options.aiSystemPrompt,
          },
        }
      : {
          options: {
            modelId: this.options.aiModelId,
            temperature: this.options.aiTemperature,
            maxTokens: this.options.aiMaxTokens,
            systemPrompt: this.options.aiSystemPrompt,
          },
        };

    this.aiProvider = factory.create(providerId, config);
    await this.aiProvider.initialize(config);
  }

  private initializeStorage(): void {
    const adapterId = this.options.storage ?? 'memory';
    this.storageAdapter = StorageFactory.create({ adapter: adapterId });
  }

  async speak(text: string, voiceId?: string): Promise<ProviderResult<AudioData>> {
    if (this.ttsProvider === null) {
      return createError({ code: 'NOT_INITIALIZED', message: 'TTS provider not initialized' });
    }

    const request: TTSRequest = voiceId !== undefined
      ? { text, voiceId }
      : { text };

    return this.ttsProvider.speak(request);
  }

  async transcribe(audio: AudioData, language?: string): Promise<ProviderResult<STTTranscription>> {
    if (this.sttProvider === null) {
      return createError({ code: 'NOT_INITIALIZED', message: 'STT provider not initialized' });
    }

    const request: STTRequest = language !== undefined
      ? { audio, language }
      : { audio };

    return this.sttProvider.transcribe(request);
  }

  async chat(message: string, context?: ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>): Promise<ProviderResult<AIResponse>> {
    if (this.aiProvider === null) {
      return createError({ code: 'NOT_INITIALIZED', message: 'AI provider not initialized' });
    }

    const messages: AIRequest['messages'] = context !== undefined
      ? [...context, { role: 'user' as const, content: message }]
      : [{ role: 'user' as const, content: message }];

    const request: AIRequest = this.buildAIRequest(messages);

    return this.aiProvider.chat(request);
  }

  private buildAIRequest(messages: AIRequest['messages']): AIRequest {
    const base: AIRequest = { messages };

    if (this.options.aiSystemPrompt !== undefined) {
      return { ...base, systemPrompt: this.options.aiSystemPrompt };
    }

    return base;
  }

  async process(text: string): Promise<ProviderResult<{ response: string; audio?: AudioData }>> {
    const chatResult = await this.chat(text);
    if (!isSuccess(chatResult)) {
      return chatResult;
    }

    const responseText = chatResult.data.content;
    const speakResult = await this.speak(responseText);

    if (isSuccess(speakResult)) {
      return {
        success: true,
        data: {
          response: responseText,
          audio: speakResult.data,
        },
      };
    }

    return {
      success: true,
      data: {
        response: responseText,
      },
    };
  }

  getTTS(): ITTSProvider | null {
    return this.ttsProvider;
  }

  getSTT(): ISTTProvider | null {
    return this.sttProvider;
  }

  getAI(): IAIProvider | null {
    return this.aiProvider;
  }

  getStorage(): IStorageAdapter | null {
    return this.storageAdapter;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  isAvailable(): boolean {
    return (
      this.initialized &&
      this.ttsProvider !== null &&
      this.sttProvider !== null &&
      this.aiProvider !== null &&
      this.ttsProvider.isAvailable() &&
      this.sttProvider.isAvailable() &&
      this.aiProvider.isAvailable()
    );
  }

  async dispose(): Promise<void> {
    const disposePromises: Array<Promise<void>> = [];

    if (this.ttsProvider !== null) {
      disposePromises.push(this.ttsProvider.dispose());
    }
    if (this.sttProvider !== null) {
      disposePromises.push(this.sttProvider.dispose());
    }
    if (this.aiProvider !== null) {
      disposePromises.push(this.aiProvider.dispose());
    }

    await Promise.all(disposePromises);

    this.ttsProvider = null;
    this.sttProvider = null;
    this.aiProvider = null;
    this.storageAdapter = null;
    this.initialized = false;
  }
}

export function createVoiceService(options?: Readonly<VoiceServiceOptions>): VoiceService {
  return new VoiceService(options);
}

export async function createInitializedVoiceService(
  options?: Readonly<VoiceServiceOptions>
): Promise<VoiceService> {
  const service = new VoiceService(options);
  await service.initialize();
  return service;
}
