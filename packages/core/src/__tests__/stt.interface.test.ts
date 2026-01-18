import { describe, it, expect } from 'vitest';
import { createConfidence } from '../interfaces/stt.interface';

describe('stt.interface', () => {
  describe('createConfidence', () => {
    it('creates valid confidence at minimum', () => {
      const confidence = createConfidence(0);
      expect(confidence).toBe(0);
    });

    it('creates valid confidence at maximum', () => {
      const confidence = createConfidence(1);
      expect(confidence).toBe(1);
    });

    it('creates valid confidence at mid-range', () => {
      const confidence = createConfidence(0.5);
      expect(confidence).toBe(0.5);
    });

    it('creates valid confidence at high value', () => {
      const confidence = createConfidence(0.95);
      expect(confidence).toBe(0.95);
    });

    it('throws for negative value', () => {
      expect(() => createConfidence(-0.1)).toThrow(RangeError);
      expect(() => createConfidence(-1)).toThrow('Confidence must be between 0 and 1');
    });

    it('throws for value above maximum', () => {
      expect(() => createConfidence(1.1)).toThrow(RangeError);
      expect(() => createConfidence(2)).toThrow('Confidence must be between 0 and 1');
    });
  });
});
