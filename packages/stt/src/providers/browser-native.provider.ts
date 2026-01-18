import type {
  STTRequest,
  STTTranscription,
  STTRealtimeRequest,
  RealtimeTranscriptionSession,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  ProviderCapabilities,
  STTProviderId,
  QualityRating,
} from '@lnflash/voice-services-core';
import { createSuccess, createError, createConfidence } from '@lnflash/voice-services-core';
import { BaseSTTProvider } from './base.provider';

const BROWSER_STT_CAPABILITIES: ProviderCapabilities = {
  streaming: false,
  realtime: true,
  browser: true,
  nodejs: false,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
  maxInputSize: 0,
} as const;

const BROWSER_STT_INFO: ProviderInfo = {
  id: 'browser-native' as STTProviderId,
  name: 'Browser Native STT',
  description: 'Free built-in browser speech recognition using Web Speech API',
  capabilities: BROWSER_STT_CAPABILITIES,
  tier: 'free',
  qualityRating: 2 as QualityRating,
} as const;

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare const webkitSpeechRecognition: SpeechRecognitionConstructor | undefined;
declare const SpeechRecognition: SpeechRecognitionConstructor | undefined;

export class BrowserNativeSTTProvider extends BaseSTTProvider {
  readonly info: ProviderInfo = BROWSER_STT_INFO;
  private recognitionConstructor: SpeechRecognitionConstructor | null = null;

  override async initialize(_config: Readonly<ProviderConfig>): Promise<void> {
    await Promise.resolve();
    if (typeof window === 'undefined') {
      throw new Error('Web Speech API is not available in this environment');
    }

    const SpeechRecognitionClass =
      typeof SpeechRecognition !== 'undefined'
        ? SpeechRecognition
        : typeof webkitSpeechRecognition !== 'undefined'
          ? webkitSpeechRecognition
          : null;

    if (SpeechRecognitionClass === null) {
      throw new Error('SpeechRecognition API is not supported in this browser');
    }

    this.recognitionConstructor = SpeechRecognitionClass;
    this.initialized = true;
  }

  override isAvailable(): boolean {
    return this.initialized && this.recognitionConstructor !== null;
  }

  async transcribe(_request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>> {
    await Promise.resolve();
    return createError(
      {
        code: 'NOT_SUPPORTED',
        message: 'Browser native STT does not support transcribing audio files. Use startRealtimeTranscription for live microphone input.',
      },
      { provider: 'browser-native', durationMs: 0 }
    );
  }

  override async startRealtimeTranscription(
    request: Readonly<STTRealtimeRequest>
  ): Promise<RealtimeTranscriptionSession> {
    await Promise.resolve();
    this.ensureInitialized();

    if (this.recognitionConstructor === null) {
      throw new Error('SpeechRecognition not available');
    }

    const recognition = new this.recognitionConstructor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    if (request.language !== undefined) {
      recognition.lang = request.language;
    }

    recognition.onresult = (event: SpeechRecognitionEvent): void => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result !== undefined && result.length > 0) {
          const alternative = result[0];
          if (alternative !== undefined) {
            request.callbacks.onTranscript(alternative.transcript, result.isFinal);
          }
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent): void => {
      request.callbacks.onError(new Error(`Speech recognition error: ${event.error}`));
    };

    recognition.start();

    return {
      stop: (): void => {
        recognition.stop();
      },
      pushAudio: this.createNoOpAudioPusher(),
    };
  }

  transcribeFromMicrophone(
    language?: string,
    onTranscript?: (text: string, isFinal: boolean) => void
  ): { stop: () => void; promise: Promise<ProviderResult<STTTranscription>> } {
    this.ensureInitialized();

    if (this.recognitionConstructor === null) {
      throw new Error('SpeechRecognition not available');
    }

    const recognition = new this.recognitionConstructor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    if (language !== undefined) {
      recognition.lang = language;
    }

    let finalTranscript = '';
    let finalConfidence = 0;

    const promise = new Promise<ProviderResult<STTTranscription>>((resolve) => {
      const startTime = Date.now();

      recognition.onresult = (event: SpeechRecognitionEvent): void => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result !== undefined && result.length > 0) {
            const alternative = result[0];
            if (alternative !== undefined) {
              if (result.isFinal) {
                finalTranscript += alternative.transcript;
                finalConfidence = alternative.confidence;
              }
              onTranscript?.(alternative.transcript, result.isFinal);
            }
          }
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent): void => {
        resolve(
          createError(
            { code: 'RECOGNITION_ERROR', message: event.error },
            { provider: 'browser-native', durationMs: Date.now() - startTime }
          )
        );
      };

      recognition.onend = (): void => {
        if (finalTranscript.length > 0) {
          const transcription: STTTranscription = {
            text: finalTranscript,
            confidence: createConfidence(Math.max(0, Math.min(1, finalConfidence))),
          };
          resolve(
            createSuccess(transcription, {
              provider: 'browser-native',
              durationMs: Date.now() - startTime,
            })
          );
        } else {
          resolve(
            createError(
              { code: 'NO_SPEECH', message: 'No speech detected' },
              { provider: 'browser-native', durationMs: Date.now() - startTime }
            )
          );
        }
      };

      recognition.start();
    });

    return {
      stop: (): void => {
        recognition.stop();
      },
      promise,
    };
  }

  private createNoOpAudioPusher(): (_chunk: Uint8Array) => void {
    return (): void => undefined;
  }

  override async dispose(): Promise<void> {
    this.recognitionConstructor = null;
    await super.dispose();
  }
}
