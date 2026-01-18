import type { TTSProviderId } from './provider.types';

export type VoiceGender = 'male' | 'female' | 'neutral';

export interface Voice {
  id: string;
  name: string;
  provider: TTSProviderId;
  language: string;
  gender?: VoiceGender;
  description?: string;
  previewUrl?: string;
  isCustom?: boolean;
  metadata?: Readonly<Record<string, unknown>>;
}

export type SpeechRate = number & { readonly __brand: 'SpeechRate' };
export type PitchValue = number & { readonly __brand: 'PitchValue' };
export type VolumeValue = number & { readonly __brand: 'VolumeValue' };

export function createSpeechRate(value: number): SpeechRate {
  if (value < 0.5 || value > 2.0) {
    throw new RangeError('SpeechRate must be between 0.5 and 2.0, got ' + String(value));
  }
  return value as SpeechRate;
}

export function createPitchValue(value: number): PitchValue {
  if (value < -1.0 || value > 1.0) {
    throw new RangeError('PitchValue must be between -1.0 and 1.0, got ' + String(value));
  }
  return value as PitchValue;
}

export function createVolumeValue(value: number): VolumeValue {
  if (value < 0.0 || value > 1.0) {
    throw new RangeError('VolumeValue must be between 0.0 and 1.0, got ' + String(value));
  }
  return value as VolumeValue;
}

export const DEFAULT_SPEECH_RATE = 1.0 as SpeechRate;
export const DEFAULT_PITCH = 0 as PitchValue;
export const DEFAULT_VOLUME = 1.0 as VolumeValue;

export enum VoiceMode {
  OFF = 'off',
  ON = 'on',
  ONLY = 'only',
}

export interface VoicePreferences {
  voiceId?: string;
  mode: VoiceMode;
  language?: string;
  speechRate?: SpeechRate;
  pitch?: PitchValue;
  volume?: VolumeValue;
}

export interface StoredVoiceSettings {
  userId: string;
  preferences: VoicePreferences;
  updatedAt: Date;
  createdAt: Date;
}

export interface VoiceRestrictions {
  maxVoicesPerUser?: number;
  allowedProviders?: readonly TTSProviderId[];
}

export interface VoiceSystemConfig {
  defaultVoiceId?: string;
  defaultMode: VoiceMode;
  availableVoices: readonly Voice[];
  restrictions?: VoiceRestrictions;
}
