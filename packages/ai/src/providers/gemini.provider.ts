import type {
  AIRequest,
  AIResponse,
  AIStreamRequest,
  AIStreamCallbacks,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  ProviderCapabilities,
  AIProviderId,
  QualityRating,
  Message,
  TokenUsage,
  FinishReason,
} from '@lnflash/voice-services-core';
import { createSuccess, createError, DEFAULT_TEMPERATURE, DEFAULT_MAX_TOKENS } from '@lnflash/voice-services-core';
import { BaseAIProvider } from './base.provider';

const GEMINI_CAPABILITIES: ProviderCapabilities = {
  streaming: true,
  realtime: false,
  browser: true,
  nodejs: true,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru', 'ar', 'hi'],
  maxInputSize: 1000000,
} as const;

const GEMINI_INFO: ProviderInfo = {
  id: 'gemini' as AIProviderId,
  name: 'Gemini (Google)',
  description: 'Google\'s most capable AI model with multimodal capabilities',
  website: 'https://deepmind.google/technologies/gemini/',
  capabilities: GEMINI_CAPABILITIES,
  tier: 'freemium',
  qualityRating: 5 as QualityRating,
} as const;

type GeminiModel = 'gemini-1.5-pro' | 'gemini-1.5-flash' | 'gemini-pro';

interface GeminiOptions {
  model?: GeminiModel;
}

export class GeminiProvider extends BaseAIProvider {
  readonly info: ProviderInfo = GEMINI_INFO;
  private genAI: unknown = null;
  private model: unknown = null;
  private readonly options: GeminiOptions = {
    model: 'gemini-1.5-pro',
  };

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('Google API key is required for Gemini provider');
    }

    try {
      const module = await import('@google/generative-ai');
      const GenAI = module.GoogleGenerativeAI;
      this.genAI = new GenAI(config.apiKey);
    } catch {
      throw new Error('Google Generative AI SDK not found. Install it with: npm install @google/generative-ai');
    }

    if (config.options !== undefined) {
      const opts = config.options as Partial<GeminiOptions>;
      if (opts.model !== undefined) {
        this.options.model = opts.model;
      }
    }

    const genAI = this.genAI as { getGenerativeModel: (config: { model: string }) => unknown };
    this.model = genAI.getGenerativeModel({ model: this.options.model ?? 'gemini-1.5-pro' });

    await super.initialize(config);
  }

  async chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    this.ensureInitialized();

    if (this.model === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'Gemini model not initialized');
    }

    const startTime = Date.now();

    try {
      const contents = this.convertMessages(request.messages);
      const systemPrompt = this.buildSystemPrompt(request.systemPrompt);

      const generationConfig: Record<string, unknown> = {
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
        maxOutputTokens: request.maxTokens !== undefined ? (request.maxTokens as number) : (DEFAULT_MAX_TOKENS as number),
      };
      if (request.topP !== undefined) {
        generationConfig['topP'] = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        generationConfig['stopSequences'] = [...request.stopSequences];
      }

      const model = this.model as {
        generateContent: (request: Record<string, unknown>) => Promise<{
          response: {
            text: () => string;
            candidates?: Array<{ finishReason?: string }>;
            usageMetadata?: { promptTokenCount: number; candidatesTokenCount: number };
          };
        }>;
      };

      const response = await model.generateContent({
        contents,
        generationConfig,
        systemInstruction: { role: 'system', parts: [{ text: systemPrompt }] },
      });

      const durationMs = Date.now() - startTime;

      const text = response.response.text();
      const candidates = response.response.candidates;
      const usageMetadata = response.response.usageMetadata;

      const finishReason = this.mapFinishReason(candidates?.[0]?.finishReason);

      const aiResponse: AIResponse = {
        content: text,
        finishReason,
      };

      if (this.options.model !== undefined) {
        (aiResponse as { model: string }).model = this.options.model;
      }

      if (usageMetadata !== undefined) {
        const usage: TokenUsage = {
          inputTokens: usageMetadata.promptTokenCount,
          outputTokens: usageMetadata.candidatesTokenCount,
        };
        (aiResponse as { usage: TokenUsage }).usage = usage;
      }

      return createSuccess(aiResponse, { provider: 'gemini', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'CHAT_FAILED', message },
        { provider: 'gemini', durationMs }
      );
    }
  }

  override async chatStream(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>> {
    this.ensureInitialized();

    if (this.model === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'Gemini model not initialized');
    }

    const startTime = Date.now();

    try {
      const contents = this.convertMessages(request.messages);
      const systemPrompt = this.buildSystemPrompt(request.systemPrompt);

      const generationConfig: Record<string, unknown> = {
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
        maxOutputTokens: request.maxTokens !== undefined ? (request.maxTokens as number) : (DEFAULT_MAX_TOKENS as number),
      };
      if (request.topP !== undefined) {
        generationConfig['topP'] = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        generationConfig['stopSequences'] = [...request.stopSequences];
      }

      const model = this.model as {
        generateContentStream: (request: Record<string, unknown>) => Promise<{
          stream: AsyncIterable<{ text: () => string }>;
        }>;
      };

      const { stream } = await model.generateContentStream({
        contents,
        generationConfig,
        systemInstruction: { role: 'system', parts: [{ text: systemPrompt }] },
      });

      const asyncIterable = this.createStreamIterable(stream, request.callbacks);
      const durationMs = Date.now() - startTime;

      return createSuccess(asyncIterable, { provider: 'gemini', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'STREAM_FAILED', message },
        { provider: 'gemini', durationMs }
      );
    }
  }

  private createStreamIterable(
    stream: AsyncIterable<{ text: () => string }>,
    callbacks: AIStreamCallbacks
  ): AsyncIterable<string> {
    return {
      [Symbol.asyncIterator]: () => {
        const iterator = stream[Symbol.asyncIterator]();
        return {
          async next(): Promise<IteratorResult<string>> {
            try {
              const result = await iterator.next();
              if (result.done === true) {
                callbacks.onComplete?.();
                return { done: true, value: undefined };
              }

              const text = result.value.text();
              if (text.length > 0) {
                callbacks.onToken(text);
                return { done: false, value: text };
              }

              return await this.next();
            } catch (error) {
              const err = error instanceof Error ? error : new Error('Stream error');
              callbacks.onError?.(err);
              throw err;
            }
          },
        };
      },
    };
  }

  private convertMessages(messages: readonly Message[]): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
    return messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        const role: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
        return {
          role,
          parts: [{ text: m.content }],
        };
      });
  }

  private mapFinishReason(reason?: string): FinishReason {
    if (reason === 'STOP') {
      return 'stop';
    }
    if (reason === 'MAX_TOKENS') {
      return 'length';
    }
    return 'error';
  }

  override async dispose(): Promise<void> {
    this.genAI = null;
    this.model = null;
    await super.dispose();
  }
}
