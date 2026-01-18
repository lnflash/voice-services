import type { AudioData } from '../types/audio.types';
import type {
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  STTProviderId,
} from '../types/provider.types';

export type Confidence = number & { readonly __brand: 'Confidence' };

export function createConfidence(value: number): Confidence {
  if (value < 0 || value > 1) {
    throw new RangeError('Confidence must be between 0 and 1, got ' + String(value));
  }
  return value as Confidence;
}

export interface STTRequest {
  audio: AudioData;
  language?: string;
  punctuate?: boolean;
}

export interface STTRealtimeCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (error: Error) => void;
}

export interface STTRealtimeRequest {
  language?: string;
  callbacks: STTRealtimeCallbacks;
}

export interface TranscribedWord {
  word: string;
  startMs: number;
  endMs: number;
  confidence: Confidence;
}

export interface STTTranscription {
  text: string;
  confidence: Confidence;
  language?: string;
  words?: readonly TranscribedWord[];
}

export interface RealtimeTranscriptionSession {
  stop: () => void;
  pushAudio: (chunk: Uint8Array) => void;
}

export interface ISTTProvider {
  readonly info: ProviderInfo;

  initialize(config: Readonly<ProviderConfig>): Promise<void>;

  transcribe(request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>>;

  startRealtimeTranscription?(request: Readonly<STTRealtimeRequest>): Promise<RealtimeTranscriptionSession>;

  isAvailable(): boolean;

  dispose(): Promise<void>;
}

export interface STTProviderFactory {
  create(providerId: STTProviderId, config: Readonly<ProviderConfig>): ISTTProvider;
  getAvailableProviders(): readonly ProviderInfo[];
}
