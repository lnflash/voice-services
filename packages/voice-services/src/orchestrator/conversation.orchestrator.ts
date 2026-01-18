import type {
  ProviderResult,
  AudioData,
  STTTranscription,
  AIResponse,
  Confidence,
} from '@lnflash/voice-services-core';
import { isSuccess, createAudioData } from '@lnflash/voice-services-core';
import type { VoiceService } from '../service/voice.service';

export interface ConversationMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly timestamp: Date;
  readonly audio?: AudioData | undefined;
}

export interface ConversationState {
  readonly id: string;
  readonly messages: readonly ConversationMessage[];
  readonly startedAt: Date;
  readonly lastActivityAt: Date;
}

export interface OrchestratorConfig {
  readonly maxHistoryLength?: number;
  readonly keepAudioInHistory?: boolean;
  readonly autoPlayResponse?: boolean;
  readonly onTranscription?: (transcription: STTTranscription) => void;
  readonly onResponse?: (response: AIResponse) => void;
  readonly onAudio?: (audio: AudioData) => void;
  readonly onError?: (error: { code: string; message: string }) => void;
}

export interface ProcessVoiceResult {
  readonly transcription: STTTranscription;
  readonly response: AIResponse;
  readonly audio?: AudioData | undefined;
}

type ConversationContext = ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>;

export class ConversationOrchestrator {
  private readonly voiceService: VoiceService;
  private readonly config: OrchestratorConfig;
  private messages: ConversationMessage[] = [];
  private conversationId: string;
  private startedAt: Date;
  private lastActivityAt: Date;

  constructor(voiceService: VoiceService, config: OrchestratorConfig = {}) {
    this.voiceService = voiceService;
    this.config = {
      maxHistoryLength: config.maxHistoryLength ?? 50,
      keepAudioInHistory: config.keepAudioInHistory ?? false,
      autoPlayResponse: config.autoPlayResponse ?? true,
      ...config,
    };
    this.conversationId = this.generateId();
    this.startedAt = new Date();
    this.lastActivityAt = new Date();
  }

  async processVoice(audioBuffer: ArrayBuffer): Promise<ProviderResult<ProcessVoiceResult>> {
    const audioData = createAudioData(audioBuffer);
    const transcriptionResult = await this.voiceService.transcribe(audioData);
    if (!isSuccess(transcriptionResult)) {
      this.config.onError?.(transcriptionResult.error);
      return transcriptionResult;
    }

    const transcription = transcriptionResult.data;
    this.config.onTranscription?.(transcription);

    return this.processTextWithTranscription(transcription.text, transcription);
  }

  async processText(text: string): Promise<ProviderResult<ProcessVoiceResult>> {
    const fakeTranscription: STTTranscription = {
      text,
      confidence: 1.0 as Confidence,
      language: 'en',
    };
    return this.processTextWithTranscription(text, fakeTranscription);
  }

  private async processTextWithTranscription(
    text: string,
    transcription: STTTranscription
  ): Promise<ProviderResult<ProcessVoiceResult>> {
    this.lastActivityAt = new Date();

    const context = this.getContext();
    const chatResult = await this.voiceService.chat(text, context);

    if (!isSuccess(chatResult)) {
      this.config.onError?.(chatResult.error);
      return chatResult;
    }

    const response = chatResult.data;
    this.config.onResponse?.(response);

    this.addMessage({
      role: 'user',
      content: text,
      timestamp: new Date(),
    });

    const speakResult = await this.voiceService.speak(response.content);

    let audio: AudioData | undefined;
    if (isSuccess(speakResult)) {
      audio = speakResult.data;
      this.config.onAudio?.(audio);
    }

    const assistantMessage: ConversationMessage = this.config.keepAudioInHistory === true && audio !== undefined
      ? {
          role: 'assistant',
          content: response.content,
          timestamp: new Date(),
          audio,
        }
      : {
          role: 'assistant',
          content: response.content,
          timestamp: new Date(),
        };

    this.addMessage(assistantMessage);

    const result: ProcessVoiceResult = audio !== undefined
      ? { transcription, response, audio }
      : { transcription, response };

    return {
      success: true,
      data: result,
    };
  }

  async speak(text: string): Promise<ProviderResult<AudioData>> {
    const result = await this.voiceService.speak(text);
    if (isSuccess(result)) {
      this.config.onAudio?.(result.data);
    } else {
      this.config.onError?.(result.error);
    }
    return result;
  }

  getState(): ConversationState {
    return {
      id: this.conversationId,
      messages: [...this.messages],
      startedAt: this.startedAt,
      lastActivityAt: this.lastActivityAt,
    };
  }

  getMessages(): readonly ConversationMessage[] {
    return [...this.messages];
  }

  getContext(): ConversationContext {
    return this.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  clear(): void {
    this.messages = [];
    this.conversationId = this.generateId();
    this.startedAt = new Date();
    this.lastActivityAt = new Date();
  }

  private addMessage(message: ConversationMessage): void {
    this.messages.push(message);

    const maxLength = this.config.maxHistoryLength ?? 50;
    if (this.messages.length > maxLength) {
      this.messages = this.messages.slice(-maxLength);
    }
  }

  private generateId(): string {
    return `conv_${String(Date.now())}_${Math.random().toString(36).slice(2, 11)}`;
  }
}

export function createConversationOrchestrator(
  voiceService: VoiceService,
  config?: OrchestratorConfig
): ConversationOrchestrator {
  return new ConversationOrchestrator(voiceService, config);
}
