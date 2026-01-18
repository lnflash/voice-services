import { describe, it, expect } from 'vitest';
import {
  createSpeechRate,
  createPitchValue,
  createVolumeValue,
  DEFAULT_SPEECH_RATE,
  DEFAULT_PITCH,
  DEFAULT_VOLUME,
  VoiceMode,
} from '../types/voice.types';

describe('voice.types', () => {
  describe('createSpeechRate', () => {
    it('creates valid speech rate at minimum', () => {
      const rate = createSpeechRate(0.5);
      expect(rate).toBe(0.5);
    });

    it('creates valid speech rate at maximum', () => {
      const rate = createSpeechRate(2.0);
      expect(rate).toBe(2.0);
    });

    it('creates valid speech rate at default', () => {
      const rate = createSpeechRate(1.0);
      expect(rate).toBe(1.0);
    });

    it('throws for value below minimum', () => {
      expect(() => createSpeechRate(0.4)).toThrow(RangeError);
      expect(() => createSpeechRate(0.49)).toThrow('SpeechRate must be between 0.5 and 2.0');
    });

    it('throws for value above maximum', () => {
      expect(() => createSpeechRate(2.1)).toThrow(RangeError);
      expect(() => createSpeechRate(3.0)).toThrow('SpeechRate must be between 0.5 and 2.0');
    });

    it('throws for negative value', () => {
      expect(() => createSpeechRate(-1)).toThrow(RangeError);
    });
  });

  describe('createPitchValue', () => {
    it('creates valid pitch at minimum', () => {
      const pitch = createPitchValue(-1.0);
      expect(pitch).toBe(-1.0);
    });

    it('creates valid pitch at maximum', () => {
      const pitch = createPitchValue(1.0);
      expect(pitch).toBe(1.0);
    });

    it('creates valid pitch at zero', () => {
      const pitch = createPitchValue(0);
      expect(pitch).toBe(0);
    });

    it('throws for value below minimum', () => {
      expect(() => createPitchValue(-1.1)).toThrow(RangeError);
      expect(() => createPitchValue(-2)).toThrow('PitchValue must be between -1.0 and 1.0');
    });

    it('throws for value above maximum', () => {
      expect(() => createPitchValue(1.1)).toThrow(RangeError);
      expect(() => createPitchValue(2)).toThrow('PitchValue must be between -1.0 and 1.0');
    });
  });

  describe('createVolumeValue', () => {
    it('creates valid volume at minimum', () => {
      const volume = createVolumeValue(0.0);
      expect(volume).toBe(0.0);
    });

    it('creates valid volume at maximum', () => {
      const volume = createVolumeValue(1.0);
      expect(volume).toBe(1.0);
    });

    it('creates valid volume at mid-range', () => {
      const volume = createVolumeValue(0.5);
      expect(volume).toBe(0.5);
    });

    it('throws for negative value', () => {
      expect(() => createVolumeValue(-0.1)).toThrow(RangeError);
      expect(() => createVolumeValue(-1)).toThrow('VolumeValue must be between 0.0 and 1.0');
    });

    it('throws for value above maximum', () => {
      expect(() => createVolumeValue(1.1)).toThrow(RangeError);
      expect(() => createVolumeValue(2)).toThrow('VolumeValue must be between 0.0 and 1.0');
    });
  });

  describe('default values', () => {
    it('DEFAULT_SPEECH_RATE is 1.0', () => {
      expect(DEFAULT_SPEECH_RATE).toBe(1.0);
    });

    it('DEFAULT_PITCH is 0', () => {
      expect(DEFAULT_PITCH).toBe(0);
    });

    it('DEFAULT_VOLUME is 1.0', () => {
      expect(DEFAULT_VOLUME).toBe(1.0);
    });
  });

  describe('VoiceMode enum', () => {
    it('has correct OFF value', () => {
      expect(VoiceMode.OFF).toBe('off');
    });

    it('has correct ON value', () => {
      expect(VoiceMode.ON).toBe('on');
    });

    it('has correct ONLY value', () => {
      expect(VoiceMode.ONLY).toBe('only');
    });
  });
});
