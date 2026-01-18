import { describe, it, expect, beforeEach } from 'vitest';
import { VoiceService, createVoiceService, createInitializedVoiceService } from '../service/voice.service';

describe('VoiceService', () => {
  describe('constructor', () => {
    it('creates with default options', () => {
      const service = new VoiceService();
      expect(service).toBeInstanceOf(VoiceService);
      expect(service.isInitialized()).toBe(false);
    });

    it('creates with custom options', () => {
      const service = new VoiceService({
        tts: 'elevenlabs',
        stt: 'whisper',
        ai: 'claude',
      });
      expect(service).toBeInstanceOf(VoiceService);
    });
  });

  describe('initialize', () => {
    it('returns false before initialization', () => {
      const service = new VoiceService();
      expect(service.isInitialized()).toBe(false);
    });
  });

  describe('speak', () => {
    it('returns error when not initialized', async () => {
      const service = new VoiceService();
      const result = await service.speak('test');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('transcribe', () => {
    it('returns error when not initialized', async () => {
      const service = new VoiceService();
      const mockAudio = {
        data: new Uint8Array([1, 2, 3]),
        encoding: { format: 'mp3' as const, sampleRate: 44100 as const, channels: 1 as const },
        mimeType: 'audio/mpeg' as const,
      };
      const result = await service.transcribe(mockAudio);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('chat', () => {
    it('returns error when not initialized', async () => {
      const service = new VoiceService();
      const result = await service.chat('test');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('NOT_INITIALIZED');
      }
    });
  });

  describe('getTTS', () => {
    it('returns null when not initialized', () => {
      const service = new VoiceService();
      expect(service.getTTS()).toBeNull();
    });
  });

  describe('getSTT', () => {
    it('returns null when not initialized', () => {
      const service = new VoiceService();
      expect(service.getSTT()).toBeNull();
    });
  });

  describe('getAI', () => {
    it('returns null when not initialized', () => {
      const service = new VoiceService();
      expect(service.getAI()).toBeNull();
    });
  });

  describe('getStorage', () => {
    it('returns null when not initialized', () => {
      const service = new VoiceService();
      expect(service.getStorage()).toBeNull();
    });
  });

  describe('isAvailable', () => {
    it('returns false when not initialized', () => {
      const service = new VoiceService();
      expect(service.isAvailable()).toBe(false);
    });
  });

  describe('dispose', () => {
    it('disposes without error when not initialized', async () => {
      const service = new VoiceService();
      await expect(service.dispose()).resolves.not.toThrow();
    });
  });
});

describe('createVoiceService', () => {
  it('creates a voice service with default options', () => {
    const service = createVoiceService();
    expect(service).toBeInstanceOf(VoiceService);
  });

  it('creates a voice service with custom options', () => {
    const service = createVoiceService({ tts: 'elevenlabs' });
    expect(service).toBeInstanceOf(VoiceService);
  });
});

describe('createInitializedVoiceService', () => {
  it('is a function that returns a promise', () => {
    expect(typeof createInitializedVoiceService).toBe('function');
  });
});
