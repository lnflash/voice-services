export type AudioFormat =
  | 'mp3'
  | 'wav'
  | 'ogg'
  | 'opus'
  | 'webm'
  | 'flac'
  | 'aac'
  | 'pcm';

export type AudioMimeType =
  | 'audio/mpeg'
  | 'audio/wav'
  | 'audio/ogg'
  | 'audio/opus'
  | 'audio/webm'
  | 'audio/flac'
  | 'audio/aac'
  | 'audio/pcm';

export type SampleRate = 8000 | 16000 | 22050 | 44100 | 48000;

export type AudioChannels = 1 | 2;

export type BitDepth = 8 | 16 | 24 | 32;

export interface AudioEncoding {
  format: AudioFormat;
  sampleRate: SampleRate;
  channels: AudioChannels;
  bitDepth?: BitDepth;
}

export interface AudioData {
  data: Uint8Array;
  encoding: AudioEncoding;
  durationMs?: number;
  mimeType: AudioMimeType;
}

export interface AudioStream {
  [Symbol.asyncIterator](): AsyncIterator<Uint8Array>;
  abort(): void;
}

const AUDIO_FORMAT_TO_MIME: Readonly<Record<AudioFormat, AudioMimeType>> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  opus: 'audio/opus',
  webm: 'audio/webm',
  flac: 'audio/flac',
  aac: 'audio/aac',
  pcm: 'audio/pcm',
} as const;

export function getMimeType(format: AudioFormat): AudioMimeType {
  return AUDIO_FORMAT_TO_MIME[format];
}

export function createAudioData(
  data: Uint8Array | ArrayBuffer,
  format: AudioFormat = 'mp3',
  sampleRate: SampleRate = 44100
): AudioData {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);

  return {
    data: bytes,
    encoding: {
      format,
      sampleRate,
      channels: 1,
    },
    mimeType: getMimeType(format),
  };
}

export function isValidSampleRate(rate: number): rate is SampleRate {
  return [8000, 16000, 22050, 44100, 48000].includes(rate);
}

export function isValidAudioFormat(format: string): format is AudioFormat {
  return ['mp3', 'wav', 'ogg', 'opus', 'webm', 'flac', 'aac', 'pcm'].includes(format);
}
