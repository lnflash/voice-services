import type {
  TTSRequest,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  ProviderCapabilities,
  AudioData,
  Voice,
  TTSProviderId,
  QualityRating,
} from '@lnflash/voice-services-core';
import { createSuccess, createError, createAudioData } from '@lnflash/voice-services-core';
import { BaseTTSProvider } from './base.provider';

const ELEVENLABS_MAX_CHARS = 5000;
const ELEVENLABS_MODEL = 'eleven_multilingual_v2';
const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';

interface ElevenLabsVoiceResponse {
  voice_id?: string;
  voiceId?: string;
  name?: string;
  category?: string;
  labels?: Record<string, string>;
  preview_url?: string;
  previewUrl?: string;
}

interface ElevenLabsGetVoicesResponse {
  voices?: ElevenLabsVoiceResponse[];
}

interface ElevenLabsClientShape {
  textToSpeech: {
    convert: (
      voiceId: string,
      options: Record<string, unknown>
    ) => Promise<ReadableStream<Uint8Array>>;
  };
  voices: {
    getAll: () => Promise<ElevenLabsGetVoicesResponse>;
  };
}

const ELEVENLABS_CAPABILITIES: ProviderCapabilities = {
  streaming: true,
  realtime: false,
  browser: true,
  nodejs: true,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'hi', 'ar', 'zh', 'ja', 'ko'],
  maxInputSize: ELEVENLABS_MAX_CHARS,
} as const;

const ELEVENLABS_INFO: ProviderInfo = {
  id: 'elevenlabs' as TTSProviderId,
  name: 'ElevenLabs',
  description: 'Ultra-realistic AI voices with emotional range',
  website: 'https://elevenlabs.io',
  capabilities: ELEVENLABS_CAPABILITIES,
  tier: 'paid',
  qualityRating: 5 as QualityRating,
} as const;

export class ElevenLabsProvider extends BaseTTSProvider {
  readonly info: ProviderInfo = ELEVENLABS_INFO;
  private client: ElevenLabsClientShape | null = null;
  private defaultVoiceId: string = DEFAULT_VOICE_ID;

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    await super.initialize(config);

    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('ElevenLabs API key is required');
    }

    try {
      const { ElevenLabsClient } = await import('@elevenlabs/elevenlabs-js');
      this.client = new ElevenLabsClient({ apiKey: config.apiKey }) as unknown as ElevenLabsClientShape;
    } catch {
      throw new Error('Failed to load @elevenlabs/elevenlabs-js. Install it as a peer dependency.');
    }
  }

  override isAvailable(): boolean {
    return this.initialized && this.client !== null;
  }

  async speak(request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'ElevenLabs client not initialized');
    }

    const text = this.prepareText(request.text, ELEVENLABS_MAX_CHARS);
    const voiceId = request.voiceId ?? this.defaultVoiceId;

    try {
      const stream = await this.client.textToSpeech.convert(voiceId, {
        text,
        modelId: ELEVENLABS_MODEL,
        voiceSettings: {
          stability: 0.5,
          similarityBoost: 0.75,
          style: 0.5,
          useSpeakerBoost: true,
        },
      });

      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];

      let done = false;
      while (!done) {
        const result = await reader.read();
        done = result.done;
        if (result.value !== undefined) {
          chunks.push(result.value);
        }
      }

      const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
      const buffer = new Uint8Array(totalLength);
      let offset = 0;

      for (const chunk of chunks) {
        buffer.set(chunk, offset);
        offset += chunk.length;
      }

      const audioData = createAudioData(buffer, 'mp3', 44100);

      return createSuccess(audioData, {
        provider: 'elevenlabs',
        durationMs: 0,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return createError(
        { code: 'TTS_ERROR', message: 'ElevenLabs TTS failed: ' + message },
        { provider: 'elevenlabs', durationMs: 0 }
      );
    }
  }

  async getVoices(): Promise<ProviderResult<readonly Voice[]>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'ElevenLabs client not initialized');
    }

    try {
      const response = await this.client.voices.getAll();
      const voiceList = response.voices ?? [];
      const voices: Voice[] = voiceList.map((v): Voice => {
        const voiceId = v.voice_id ?? v.voiceId ?? '';
        const voiceName = v.name ?? 'Unknown';

        const voice: Voice = {
          id: voiceId,
          name: voiceName,
          provider: 'elevenlabs',
          language: v.labels?.['accent'] ?? 'en',
        };

        const gender = this.mapGender(v.labels?.['gender']);
        if (gender !== undefined) {
          voice.gender = gender;
        }

        if (v.category !== undefined) {
          voice.description = v.category;
          voice.isCustom = v.category === 'cloned';
        }

        const previewUrl = v.preview_url ?? v.previewUrl;
        if (previewUrl !== undefined) {
          voice.previewUrl = previewUrl;
        }

        return voice;
      });

      return createSuccess(voices);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return createError({ code: 'VOICES_ERROR', message: 'Failed to fetch voices: ' + message });
    }
  }

  setDefaultVoice(voiceId: string): void {
    this.defaultVoiceId = voiceId;
  }

  private mapGender(gender: string | undefined): 'male' | 'female' | 'neutral' | undefined {
    if (gender === 'male') return 'male';
    if (gender === 'female') return 'female';
    return undefined;
  }

  override async dispose(): Promise<void> {
    await super.dispose();
    this.client = null;
  }
}
