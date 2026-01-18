import { describe, it, expect } from 'vitest';
import {
  createTemperature,
  createTopP,
  createMaxTokens,
  DEFAULT_TEMPERATURE,
  DEFAULT_TOP_P,
  DEFAULT_MAX_TOKENS,
} from '../interfaces/ai.interface';

describe('ai.interface', () => {
  describe('createTemperature', () => {
    it('creates valid temperature at minimum', () => {
      const temp = createTemperature(0);
      expect(temp).toBe(0);
    });

    it('creates valid temperature at maximum', () => {
      const temp = createTemperature(2);
      expect(temp).toBe(2);
    });

    it('creates valid temperature at default', () => {
      const temp = createTemperature(0.7);
      expect(temp).toBe(0.7);
    });

    it('creates valid temperature at 1', () => {
      const temp = createTemperature(1);
      expect(temp).toBe(1);
    });

    it('throws for negative value', () => {
      expect(() => createTemperature(-0.1)).toThrow(RangeError);
      expect(() => createTemperature(-1)).toThrow('Temperature must be between 0 and 2');
    });

    it('throws for value above maximum', () => {
      expect(() => createTemperature(2.1)).toThrow(RangeError);
      expect(() => createTemperature(3)).toThrow('Temperature must be between 0 and 2');
    });
  });

  describe('createTopP', () => {
    it('creates valid topP at minimum', () => {
      const topP = createTopP(0);
      expect(topP).toBe(0);
    });

    it('creates valid topP at maximum', () => {
      const topP = createTopP(1);
      expect(topP).toBe(1);
    });

    it('creates valid topP at mid-range', () => {
      const topP = createTopP(0.5);
      expect(topP).toBe(0.5);
    });

    it('throws for negative value', () => {
      expect(() => createTopP(-0.1)).toThrow(RangeError);
      expect(() => createTopP(-1)).toThrow('TopP must be between 0 and 1');
    });

    it('throws for value above maximum', () => {
      expect(() => createTopP(1.1)).toThrow(RangeError);
      expect(() => createTopP(2)).toThrow('TopP must be between 0 and 1');
    });
  });

  describe('createMaxTokens', () => {
    it('creates valid maxTokens at minimum', () => {
      const tokens = createMaxTokens(1);
      expect(tokens).toBe(1);
    });

    it('creates valid maxTokens at large value', () => {
      const tokens = createMaxTokens(100000);
      expect(tokens).toBe(100000);
    });

    it('creates valid maxTokens at default', () => {
      const tokens = createMaxTokens(4096);
      expect(tokens).toBe(4096);
    });

    it('throws for zero', () => {
      expect(() => createMaxTokens(0)).toThrow(RangeError);
      expect(() => createMaxTokens(0)).toThrow('MaxTokens must be a positive integer');
    });

    it('throws for negative value', () => {
      expect(() => createMaxTokens(-1)).toThrow(RangeError);
      expect(() => createMaxTokens(-100)).toThrow('MaxTokens must be a positive integer');
    });

    it('throws for non-integer value', () => {
      expect(() => createMaxTokens(1.5)).toThrow(RangeError);
      expect(() => createMaxTokens(100.1)).toThrow('MaxTokens must be a positive integer');
    });
  });

  describe('default values', () => {
    it('DEFAULT_TEMPERATURE is 0.7', () => {
      expect(DEFAULT_TEMPERATURE).toBe(0.7);
    });

    it('DEFAULT_TOP_P is 1.0', () => {
      expect(DEFAULT_TOP_P).toBe(1.0);
    });

    it('DEFAULT_MAX_TOKENS is 4096', () => {
      expect(DEFAULT_MAX_TOKENS).toBe(4096);
    });
  });
});
