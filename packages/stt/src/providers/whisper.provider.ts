import type {
  STTRequest,
  STTTranscription,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  ProviderCapabilities,
  STTProviderId,
  QualityRating,
  TranscribedWord,
} from '@lnflash/voice-services-core';
import { createSuccess, createError, createConfidence } from '@lnflash/voice-services-core';
import { BaseSTTProvider } from './base.provider';

const WHISPER_MAX_FILE_SIZE_MB = 25;
const WHISPER_MAX_FILE_SIZE_BYTES = WHISPER_MAX_FILE_SIZE_MB * 1024 * 1024;

const WHISPER_CAPABILITIES: ProviderCapabilities = {
  streaming: false,
  realtime: false,
  browser: false,
  nodejs: true,
  languages: [
    'en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ru', 'zh', 'ja', 'ko',
    'ar', 'hi', 'tr', 'vi', 'th', 'id', 'ms', 'fil', 'uk', 'cs', 'ro', 'el',
    'hu', 'sv', 'da', 'fi', 'no', 'sk', 'hr', 'bg', 'sr', 'sl', 'et', 'lv', 'lt',
  ],
  maxInputSize: WHISPER_MAX_FILE_SIZE_BYTES,
} as const;

const WHISPER_INFO: ProviderInfo = {
  id: 'whisper' as STTProviderId,
  name: 'OpenAI Whisper',
  description: 'High-accuracy speech recognition using OpenAI Whisper API',
  website: 'https://openai.com/whisper',
  capabilities: WHISPER_CAPABILITIES,
  tier: 'paid',
  qualityRating: 5 as QualityRating,
} as const;

type WhisperModel = 'whisper-1';
type WhisperResponseFormat = 'json' | 'text' | 'srt' | 'verbose_json' | 'vtt';

interface WhisperOptions {
  model?: WhisperModel;
  responseFormat?: WhisperResponseFormat;
  temperature?: number;
  prompt?: string;
}

interface WhisperVerboseResponse {
  task: string;
  language: string;
  duration: number;
  text: string;
  words?: ReadonlyArray<{
    word: string;
    start: number;
    end: number;
  }>;
  segments?: ReadonlyArray<{
    id: number;
    start: number;
    end: number;
    text: string;
  }>;
}

interface OpenAIClientOptions {
  apiKey: string;
  baseURL?: string | undefined;
  timeout?: number | undefined;
}

interface TranscriptionParams {
  file: File;
  model: WhisperModel;
  language?: string | undefined;
  response_format?: WhisperResponseFormat | undefined;
  temperature?: number | undefined;
  prompt?: string | undefined;
}

interface OpenAIClient {
  audio: {
    transcriptions: {
      create: (params: TranscriptionParams) => Promise<WhisperVerboseResponse | string>;
    };
  };
}

export class WhisperProvider extends BaseSTTProvider {
  readonly info: ProviderInfo = WHISPER_INFO;
  private client: OpenAIClient | null = null;
  private readonly options: WhisperOptions = {
    model: 'whisper-1',
    responseFormat: 'verbose_json',
  };

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('OpenAI API key is required for Whisper provider');
    }

    try {
      const { default: OpenAI } = await import('openai') as { default: new (opts: OpenAIClientOptions) => OpenAIClient };
      const clientOptions: OpenAIClientOptions = {
        apiKey: config.apiKey,
        timeout: config.timeout ?? 60000,
      };
      if (config.baseUrl !== undefined) {
        clientOptions.baseURL = config.baseUrl;
      }
      this.client = new OpenAI(clientOptions);
    } catch {
      throw new Error(
        'OpenAI SDK not found. Install it with: npm install openai'
      );
    }

    if (config.options !== undefined) {
      const opts = config.options as Partial<WhisperOptions>;
      if (opts.model !== undefined) this.options.model = opts.model;
      if (opts.responseFormat !== undefined) this.options.responseFormat = opts.responseFormat;
      if (opts.temperature !== undefined) this.options.temperature = opts.temperature;
      if (opts.prompt !== undefined) this.options.prompt = opts.prompt;
    }

    await super.initialize(config);
  }

  async transcribe(request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'Whisper client not initialized');
    }

    const startTime = Date.now();

    if (request.audio.data.length > WHISPER_MAX_FILE_SIZE_BYTES) {
      return createError(
        {
          code: 'FILE_TOO_LARGE',
          message: `Audio file exceeds maximum size of ${String(WHISPER_MAX_FILE_SIZE_MB)}MB`,
        },
        { provider: 'whisper', durationMs: Date.now() - startTime }
      );
    }

    try {
      const audioBytes = new Uint8Array(request.audio.data);
      const audioBlob = new Blob([audioBytes], { type: request.audio.mimeType });
      const audioFile = new File([audioBlob], `audio.${request.audio.encoding.format}`, {
        type: request.audio.mimeType,
      });

      const transcriptionParams: TranscriptionParams = {
        file: audioFile,
        model: this.options.model ?? 'whisper-1',
      };
      if (request.language !== undefined) {
        transcriptionParams.language = request.language;
      }
      if (this.options.responseFormat !== undefined) {
        transcriptionParams.response_format = this.options.responseFormat;
      }
      if (this.options.temperature !== undefined) {
        transcriptionParams.temperature = this.options.temperature;
      }
      if (this.options.prompt !== undefined) {
        transcriptionParams.prompt = this.options.prompt;
      }

      const response = await this.client.audio.transcriptions.create(transcriptionParams);

      const durationMs = Date.now() - startTime;

      if (typeof response === 'string') {
        const transcription: STTTranscription = {
          text: response,
          confidence: createConfidence(0.9),
        };
        return createSuccess(transcription, { provider: 'whisper', durationMs });
      }

      const transcription: STTTranscription = {
        text: response.text,
        confidence: createConfidence(0.95),
        language: response.language,
      };

      if (response.words !== undefined) {
        const words: TranscribedWord[] = response.words.map((w) => ({
          word: w.word,
          startMs: Math.round(w.start * 1000),
          endMs: Math.round(w.end * 1000),
          confidence: createConfidence(0.95),
        }));
        (transcription as { words: readonly TranscribedWord[] }).words = words;
      }

      return createSuccess(transcription, { provider: 'whisper', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown transcription error';

      return createError(
        { code: 'TRANSCRIPTION_FAILED', message },
        { provider: 'whisper', durationMs }
      );
    }
  }

  override async dispose(): Promise<void> {
    this.client = null;
    await super.dispose();
  }
}
