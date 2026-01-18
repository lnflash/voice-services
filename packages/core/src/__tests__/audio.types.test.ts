import { describe, it, expect } from 'vitest';
import {
  getMimeType,
  createAudioData,
  isValidSampleRate,
  isValidAudioFormat,
} from '../types/audio.types';
import type { AudioFormat, SampleRate } from '../types/audio.types';

describe('audio.types', () => {
  describe('getMimeType', () => {
    it('returns correct mime type for mp3', () => {
      expect(getMimeType('mp3')).toBe('audio/mpeg');
    });

    it('returns correct mime type for wav', () => {
      expect(getMimeType('wav')).toBe('audio/wav');
    });

    it('returns correct mime type for ogg', () => {
      expect(getMimeType('ogg')).toBe('audio/ogg');
    });

    it('returns correct mime type for opus', () => {
      expect(getMimeType('opus')).toBe('audio/opus');
    });

    it('returns correct mime type for webm', () => {
      expect(getMimeType('webm')).toBe('audio/webm');
    });

    it('returns correct mime type for flac', () => {
      expect(getMimeType('flac')).toBe('audio/flac');
    });

    it('returns correct mime type for aac', () => {
      expect(getMimeType('aac')).toBe('audio/aac');
    });

    it('returns correct mime type for pcm', () => {
      expect(getMimeType('pcm')).toBe('audio/pcm');
    });
  });

  describe('createAudioData', () => {
    it('creates audio data from Uint8Array with defaults', () => {
      const data = new Uint8Array([1, 2, 3, 4]);
      const result = createAudioData(data);

      expect(result.data).toEqual(data);
      expect(result.encoding.format).toBe('mp3');
      expect(result.encoding.sampleRate).toBe(44100);
      expect(result.encoding.channels).toBe(1);
      expect(result.mimeType).toBe('audio/mpeg');
    });

    it('creates audio data from ArrayBuffer', () => {
      const buffer = new ArrayBuffer(8);
      const result = createAudioData(buffer);

      expect(result.data).toBeInstanceOf(Uint8Array);
      expect(result.data.byteLength).toBe(8);
    });

    it('creates audio data with custom format', () => {
      const data = new Uint8Array([1, 2, 3]);
      const result = createAudioData(data, 'wav');

      expect(result.encoding.format).toBe('wav');
      expect(result.mimeType).toBe('audio/wav');
    });

    it('creates audio data with custom sample rate', () => {
      const data = new Uint8Array([1, 2, 3]);
      const result = createAudioData(data, 'ogg', 48000);

      expect(result.encoding.sampleRate).toBe(48000);
    });

    it('creates audio data with all formats', () => {
      const formats: AudioFormat[] = ['mp3', 'wav', 'ogg', 'opus', 'webm', 'flac', 'aac', 'pcm'];
      const data = new Uint8Array([1]);

      for (const format of formats) {
        const result = createAudioData(data, format);
        expect(result.encoding.format).toBe(format);
      }
    });

    it('creates audio data with all sample rates', () => {
      const sampleRates: SampleRate[] = [8000, 16000, 22050, 44100, 48000];
      const data = new Uint8Array([1]);

      for (const rate of sampleRates) {
        const result = createAudioData(data, 'mp3', rate);
        expect(result.encoding.sampleRate).toBe(rate);
      }
    });
  });

  describe('isValidSampleRate', () => {
    it('returns true for valid sample rates', () => {
      expect(isValidSampleRate(8000)).toBe(true);
      expect(isValidSampleRate(16000)).toBe(true);
      expect(isValidSampleRate(22050)).toBe(true);
      expect(isValidSampleRate(44100)).toBe(true);
      expect(isValidSampleRate(48000)).toBe(true);
    });

    it('returns false for invalid sample rates', () => {
      expect(isValidSampleRate(0)).toBe(false);
      expect(isValidSampleRate(1000)).toBe(false);
      expect(isValidSampleRate(96000)).toBe(false);
      expect(isValidSampleRate(-1)).toBe(false);
      expect(isValidSampleRate(44101)).toBe(false);
    });
  });

  describe('isValidAudioFormat', () => {
    it('returns true for valid formats', () => {
      expect(isValidAudioFormat('mp3')).toBe(true);
      expect(isValidAudioFormat('wav')).toBe(true);
      expect(isValidAudioFormat('ogg')).toBe(true);
      expect(isValidAudioFormat('opus')).toBe(true);
      expect(isValidAudioFormat('webm')).toBe(true);
      expect(isValidAudioFormat('flac')).toBe(true);
      expect(isValidAudioFormat('aac')).toBe(true);
      expect(isValidAudioFormat('pcm')).toBe(true);
    });

    it('returns false for invalid formats', () => {
      expect(isValidAudioFormat('mp4')).toBe(false);
      expect(isValidAudioFormat('avi')).toBe(false);
      expect(isValidAudioFormat('')).toBe(false);
      expect(isValidAudioFormat('MP3')).toBe(false);
      expect(isValidAudioFormat('unknown')).toBe(false);
    });
  });
});
