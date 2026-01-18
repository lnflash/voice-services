import type { AudioData, AudioStream } from '../types/audio.types';
import type { Voice, SpeechRate, PitchValue } from '../types/voice.types';
import type {
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  TTSProviderId,
} from '../types/provider.types';

export interface TTSRequest {
  text: string;
  voiceId?: string;
  language?: string;
  speed?: SpeechRate;
  pitch?: PitchValue;
}

export interface TTSStreamRequest extends TTSRequest {
  onChunk: (chunk: Uint8Array) => void;
}

export interface ITTSProvider {
  readonly info: ProviderInfo;

  initialize(config: Readonly<ProviderConfig>): Promise<void>;

  speak(request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>>;

  speakStream?(request: Readonly<TTSStreamRequest>): Promise<ProviderResult<AudioStream>>;

  getVoices(): Promise<ProviderResult<readonly Voice[]>>;

  isAvailable(): boolean;

  dispose(): Promise<void>;
}

export interface TTSProviderFactory {
  create(providerId: TTSProviderId, config: Readonly<ProviderConfig>): ITTSProvider;
  getAvailableProviders(): readonly ProviderInfo[];
}
