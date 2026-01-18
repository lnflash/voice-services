import { describe, it, expect } from 'vitest';
import {
  isSuccess,
  isError,
  createSuccess,
  createError,
} from '../types/provider.types';
import type { ProviderResult, ProviderError, ProviderMetadata } from '../types/provider.types';

describe('provider.types', () => {
  describe('isSuccess', () => {
    it('returns true for successful result', () => {
      const result: ProviderResult<string> = { success: true, data: 'test' };
      expect(isSuccess(result)).toBe(true);
    });

    it('returns false for error result', () => {
      const result: ProviderResult<string> = {
        success: false,
        error: { code: 'ERR', message: 'error' },
      };
      expect(isSuccess(result)).toBe(false);
    });

    it('returns true for successful result with metadata', () => {
      const metadata: ProviderMetadata = { provider: 'claude', durationMs: 100 };
      const result: ProviderResult<number> = { success: true, data: 42, metadata };
      expect(isSuccess(result)).toBe(true);
    });
  });

  describe('isError', () => {
    it('returns false for successful result', () => {
      const result: ProviderResult<string> = { success: true, data: 'test' };
      expect(isError(result)).toBe(false);
    });

    it('returns true for error result', () => {
      const result: ProviderResult<string> = {
        success: false,
        error: { code: 'ERR', message: 'error' },
      };
      expect(isError(result)).toBe(true);
    });

    it('returns true for error result with metadata', () => {
      const metadata: ProviderMetadata = { provider: 'openai', durationMs: 50 };
      const result: ProviderResult<string> = {
        success: false,
        error: { code: 'TIMEOUT', message: 'Request timed out' },
        metadata,
      };
      expect(isError(result)).toBe(true);
    });
  });

  describe('createSuccess', () => {
    it('creates a successful result without metadata', () => {
      const result = createSuccess('hello');
      expect(result).toEqual({ success: true, data: 'hello' });
    });

    it('creates a successful result with metadata', () => {
      const metadata: ProviderMetadata = { provider: 'gemini', durationMs: 200 };
      const result = createSuccess({ value: 123 }, metadata);
      expect(result).toEqual({
        success: true,
        data: { value: 123 },
        metadata,
      });
    });

    it('handles null data', () => {
      const result = createSuccess(null);
      expect(result).toEqual({ success: true, data: null });
    });

    it('handles array data', () => {
      const result = createSuccess([1, 2, 3]);
      expect(result).toEqual({ success: true, data: [1, 2, 3] });
    });
  });

  describe('createError', () => {
    it('creates an error result without metadata', () => {
      const error: ProviderError = { code: 'NOT_FOUND', message: 'Resource not found' };
      const result = createError<string>(error);
      expect(result).toEqual({ success: false, error });
    });

    it('creates an error result with metadata', () => {
      const error: ProviderError = { code: 'RATE_LIMIT', message: 'Too many requests' };
      const metadata: ProviderMetadata = { provider: 'xai', durationMs: 10 };
      const result = createError<number>(error, metadata);
      expect(result).toEqual({ success: false, error, metadata });
    });

    it('handles error with details', () => {
      const error: ProviderError = {
        code: 'VALIDATION',
        message: 'Invalid input',
        details: { field: 'text', reason: 'too long' },
      };
      const result = createError<string>(error);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.details).toEqual({ field: 'text', reason: 'too long' });
      }
    });
  });

  describe('type guard usage patterns', () => {
    it('narrows type correctly with isSuccess', () => {
      const result: ProviderResult<string> = createSuccess('data');
      if (isSuccess(result)) {
        expect(result.data).toBe('data');
      } else {
        throw new Error('Should not reach here');
      }
    });

    it('narrows type correctly with isError', () => {
      const result: ProviderResult<string> = createError({ code: 'ERR', message: 'msg' });
      if (isError(result)) {
        expect(result.error.code).toBe('ERR');
      } else {
        throw new Error('Should not reach here');
      }
    });
  });
});
