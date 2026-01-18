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
  SpeechRate,
  PitchValue,
} from '@lnflash/voice-services-core';
import { createSuccess, createError, createAudioData } from '@lnflash/voice-services-core';
import { BaseTTSProvider } from './base.provider';

const BROWSER_MAX_CHARS = 32767;

const BROWSER_CAPABILITIES: ProviderCapabilities = {
  streaming: false,
  realtime: true,
  browser: true,
  nodejs: false,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
  maxInputSize: BROWSER_MAX_CHARS,
} as const;

const BROWSER_INFO: ProviderInfo = {
  id: 'browser-native' as TTSProviderId,
  name: 'Browser Native',
  description: 'Free built-in browser TTS using Web Speech API',
  capabilities: BROWSER_CAPABILITIES,
  tier: 'free',
  qualityRating: 2 as QualityRating,
} as const;

interface SpeechSynthesisVoiceExtended extends SpeechSynthesisVoice {
  readonly voiceURI: string;
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
  readonly default: boolean;
}

export class BrowserNativeProvider extends BaseTTSProvider {
  readonly info: ProviderInfo = BROWSER_INFO;
  private synthesis: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoiceExtended[] = [];

  override async initialize(_config: Readonly<ProviderConfig>): Promise<void> {
    if (typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') {
      throw new Error('Web Speech API is not available in this environment');
    }

    this.synthesis = window.speechSynthesis;
    await this.loadVoices();
    this.initialized = true;
  }

  private async loadVoices(): Promise<void> {
    return new Promise((resolve) => {
      const loadVoicesInternal = (): void => {
        this.voices = (this.synthesis?.getVoices() ?? []) as SpeechSynthesisVoiceExtended[];
        if (this.voices.length > 0) {
          resolve();
        }
      };

      loadVoicesInternal();

      if (this.voices.length === 0 && this.synthesis !== null) {
        this.synthesis.onvoiceschanged = (): void => {
          loadVoicesInternal();
          resolve();
        };

        setTimeout(resolve, 1000);
      }
    });
  }

  override isAvailable(): boolean {
    return this.initialized && this.synthesis !== null;
  }

  async speak(request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>> {
    this.ensureInitialized();

    if (this.synthesis === null) {
      return this.createErrorResult('NOT_AVAILABLE', 'Speech synthesis not available');
    }

    const text = this.prepareText(request.text, BROWSER_MAX_CHARS);

    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);

      if (request.voiceId !== undefined) {
        const voice = this.voices.find((v) => v.voiceURI === request.voiceId);
        if (voice !== undefined) {
          utterance.voice = voice;
        }
      }

      if (request.language !== undefined) {
        utterance.lang = request.language;
      }

      if (request.speed !== undefined) {
        utterance.rate = request.speed as number;
      }

      if (request.pitch !== undefined) {
        utterance.pitch = (request.pitch as number) + 1;
      }

      utterance.onend = (): void => {
        const emptyAudio = createAudioData(new Uint8Array(0), 'pcm', 44100);
        resolve(createSuccess(emptyAudio, { provider: 'browser-native', durationMs: 0 }));
      };

      utterance.onerror = (event): void => {
        resolve(
          createError(
            { code: 'TTS_ERROR', message: 'Speech synthesis failed: ' + event.error },
            { provider: 'browser-native', durationMs: 0 }
          )
        );
      };

      this.synthesis?.speak(utterance);
    });
  }

  async getVoices(): Promise<ProviderResult<readonly Voice[]>> {
    await Promise.resolve();
    this.ensureInitialized();

    const mappedVoices: Voice[] = this.voices.map((v): Voice => ({
      id: v.voiceURI,
      name: v.name,
      provider: 'browser-native',
      language: v.lang,
      isCustom: false,
    }));

    return createSuccess(mappedVoices);
  }

  speakDirect(text: string, voiceId?: string, rate?: SpeechRate, pitch?: PitchValue): void {
    if (this.synthesis === null) {
      throw new Error('Speech synthesis not available');
    }

    const utterance = new SpeechSynthesisUtterance(text);

    if (voiceId !== undefined) {
      const voice = this.voices.find((v) => v.voiceURI === voiceId);
      if (voice !== undefined) {
        utterance.voice = voice;
      }
    }

    if (rate !== undefined) {
      utterance.rate = rate as number;
    }

    if (pitch !== undefined) {
      utterance.pitch = (pitch as number) + 1;
    }

    this.synthesis.speak(utterance);
  }

  cancel(): void {
    this.synthesis?.cancel();
  }

  pause(): void {
    this.synthesis?.pause();
  }

  resume(): void {
    this.synthesis?.resume();
  }

  override async dispose(): Promise<void> {
    this.cancel();
    await super.dispose();
    this.synthesis = null;
    this.voices = [];
  }
}
