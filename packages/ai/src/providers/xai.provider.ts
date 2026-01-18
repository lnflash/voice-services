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

const XAI_BASE_URL = 'https://api.x.ai/v1';

const XAI_CAPABILITIES: ProviderCapabilities = {
  streaming: true,
  realtime: false,
  browser: false,
  nodejs: true,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru'],
  maxInputSize: 128000,
} as const;

const XAI_INFO: ProviderInfo = {
  id: 'xai' as AIProviderId,
  name: 'xAI (Grok)',
  description: 'Grok AI models from xAI with real-time knowledge',
  website: 'https://x.ai',
  capabilities: XAI_CAPABILITIES,
  tier: 'paid',
  qualityRating: 4 as QualityRating,
} as const;

type XAIModel = 'grok-beta' | 'grok-2' | 'grok-2-mini';

interface XAIOptions {
  model?: XAIModel;
}

interface XAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface XAIChoice {
  index: number;
  message: { role: string; content: string };
  finish_reason: string | null;
}

interface XAIResponse {
  id: string;
  choices: XAIChoice[];
  model: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface XAIStreamChoice {
  delta: { content?: string };
  finish_reason: string | null;
}

interface XAIStreamChunk {
  choices: XAIStreamChoice[];
}

interface XAIClientOptions {
  apiKey: string;
  baseURL: string;
  timeout?: number | undefined;
}

interface XAIClient {
  chat: {
    completions: {
      create: (params: {
        model: XAIModel;
        messages: XAIMessage[];
        max_tokens?: number;
        temperature?: number;
        top_p?: number;
        stop?: string[];
        stream?: boolean;
      }) => Promise<XAIResponse | AsyncIterable<XAIStreamChunk>>;
    };
  };
}

export class XAIProvider extends BaseAIProvider {
  readonly info: ProviderInfo = XAI_INFO;
  private client: XAIClient | null = null;
  private readonly options: XAIOptions = {
    model: 'grok-2',
  };

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('xAI API key is required for xAI provider');
    }

    try {
      const { default: OpenAI } = await import('openai') as { default: new (opts: XAIClientOptions) => XAIClient };
      this.client = new OpenAI({
        apiKey: config.apiKey,
        baseURL: config.baseUrl ?? XAI_BASE_URL,
        timeout: config.timeout ?? 60000,
      });
    } catch {
      throw new Error('OpenAI SDK not found. Install it with: npm install openai (xAI uses OpenAI-compatible API)');
    }

    if (config.options !== undefined) {
      const opts = config.options as Partial<XAIOptions>;
      if (opts.model !== undefined) {
        this.options.model = opts.model;
      }
    }

    await super.initialize(config);
  }

  async chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'xAI client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages, request.systemPrompt);

      const createParams: Parameters<typeof this.client.chat.completions.create>[0] = {
        model: this.options.model ?? 'grok-2',
        messages,
        max_tokens: request.maxTokens !== undefined ? (request.maxTokens as number) : (DEFAULT_MAX_TOKENS as number),
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
      };
      if (request.topP !== undefined) {
        createParams.top_p = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        createParams.stop = [...request.stopSequences];
      }

      const response = await this.client.chat.completions.create(createParams) as XAIResponse;

      const durationMs = Date.now() - startTime;

      const choice = response.choices[0];
      if (choice === undefined) {
        return createError(
          { code: 'NO_RESPONSE', message: 'No response from xAI' },
          { provider: 'xai', durationMs }
        );
      }

      const finishReason = this.mapFinishReason(choice.finish_reason);
      const usage: TokenUsage = {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
      };

      const aiResponse: AIResponse = {
        content: choice.message.content,
        finishReason,
        usage,
        model: response.model,
      };

      return createSuccess(aiResponse, { provider: 'xai', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'CHAT_FAILED', message },
        { provider: 'xai', durationMs }
      );
    }
  }

  override async chatStream(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'xAI client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages, request.systemPrompt);

      const streamParams: Parameters<typeof this.client.chat.completions.create>[0] = {
        model: this.options.model ?? 'grok-2',
        messages,
        max_tokens: request.maxTokens !== undefined ? (request.maxTokens as number) : (DEFAULT_MAX_TOKENS as number),
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
        stream: true,
      };
      if (request.topP !== undefined) {
        streamParams.top_p = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        streamParams.stop = [...request.stopSequences];
      }

      const stream = await this.client.chat.completions.create(streamParams) as AsyncIterable<XAIStreamChunk>;

      const asyncIterable = this.createStreamIterable(stream, request.callbacks);
      const durationMs = Date.now() - startTime;

      return createSuccess(asyncIterable, { provider: 'xai', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'STREAM_FAILED', message },
        { provider: 'xai', durationMs }
      );
    }
  }

  private createStreamIterable(
    stream: AsyncIterable<XAIStreamChunk>,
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

              const chunk = result.value;
              const content = chunk.choices[0]?.delta.content;
              if (content !== undefined) {
                callbacks.onToken(content);
                return { done: false, value: content };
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

  private convertMessages(messages: readonly Message[], systemPrompt?: string): XAIMessage[] {
    const result: XAIMessage[] = [];

    const system = this.buildSystemPrompt(systemPrompt);
    result.push({ role: 'system', content: system });

    for (const m of messages) {
      if (m.role === 'system') {
        continue;
      }
      result.push({
        role: m.role,
        content: m.content,
      });
    }

    return result;
  }

  private mapFinishReason(reason: string | null): FinishReason {
    if (reason === 'stop') {
      return 'stop';
    }
    if (reason === 'length') {
      return 'length';
    }
    return 'error';
  }

  override async dispose(): Promise<void> {
    this.client = null;
    await super.dispose();
  }
}
