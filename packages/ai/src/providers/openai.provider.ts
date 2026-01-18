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

const OPENAI_CAPABILITIES: ProviderCapabilities = {
  streaming: true,
  realtime: false,
  browser: false,
  nodejs: true,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru', 'ar', 'hi'],
  maxInputSize: 128000,
} as const;

const OPENAI_INFO: ProviderInfo = {
  id: 'openai' as AIProviderId,
  name: 'OpenAI (GPT)',
  description: 'GPT-4 and GPT-3.5 models from OpenAI',
  website: 'https://openai.com',
  capabilities: OPENAI_CAPABILITIES,
  tier: 'paid',
  qualityRating: 5 as QualityRating,
} as const;

type OpenAIModel = 'gpt-4o' | 'gpt-4o-mini' | 'gpt-4-turbo' | 'gpt-3.5-turbo';

interface OpenAIOptions {
  model?: OpenAIModel;
}

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIChoice {
  index: number;
  message: { role: string; content: string };
  finish_reason: string | null;
}

interface OpenAIResponse {
  id: string;
  choices: OpenAIChoice[];
  model: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface OpenAIStreamChoice {
  delta: { content?: string };
  finish_reason: string | null;
}

interface OpenAIStreamChunk {
  choices: OpenAIStreamChoice[];
}

interface OpenAIClientOptions {
  apiKey: string;
  baseURL?: string | undefined;
  timeout?: number | undefined;
}

interface OpenAIClient {
  chat: {
    completions: {
      create: (params: {
        model: OpenAIModel;
        messages: OpenAIMessage[];
        max_tokens?: number;
        temperature?: number;
        top_p?: number;
        stop?: string[];
        stream?: boolean;
      }) => Promise<OpenAIResponse | AsyncIterable<OpenAIStreamChunk>>;
    };
  };
}

export class OpenAIProvider extends BaseAIProvider {
  readonly info: ProviderInfo = OPENAI_INFO;
  private client: OpenAIClient | null = null;
  private readonly options: OpenAIOptions = {
    model: 'gpt-4o',
  };

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('OpenAI API key is required for OpenAI provider');
    }

    try {
      const { default: OpenAI } = await import('openai') as { default: new (opts: OpenAIClientOptions) => OpenAIClient };
      const clientOptions: OpenAIClientOptions = {
        apiKey: config.apiKey,
        timeout: config.timeout ?? 60000,
      };
      if (config.baseUrl !== undefined) {
        clientOptions.baseURL = config.baseUrl;
      }
      this.client = new OpenAI(clientOptions);
    } catch {
      throw new Error('OpenAI SDK not found. Install it with: npm install openai');
    }

    if (config.options !== undefined) {
      const opts = config.options as Partial<OpenAIOptions>;
      if (opts.model !== undefined) {
        this.options.model = opts.model;
      }
    }

    await super.initialize(config);
  }

  async chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'OpenAI client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages, request.systemPrompt);

      const createParams: Parameters<typeof this.client.chat.completions.create>[0] = {
        model: this.options.model ?? 'gpt-4o',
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

      const response = await this.client.chat.completions.create(createParams) as OpenAIResponse;

      const durationMs = Date.now() - startTime;

      const choice = response.choices[0];
      if (choice === undefined) {
        return createError(
          { code: 'NO_RESPONSE', message: 'No response from OpenAI' },
          { provider: 'openai', durationMs }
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

      return createSuccess(aiResponse, { provider: 'openai', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'CHAT_FAILED', message },
        { provider: 'openai', durationMs }
      );
    }
  }

  override async chatStream(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'OpenAI client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages, request.systemPrompt);

      const streamParams: Parameters<typeof this.client.chat.completions.create>[0] = {
        model: this.options.model ?? 'gpt-4o',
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

      const stream = await this.client.chat.completions.create(streamParams) as AsyncIterable<OpenAIStreamChunk>;

      const asyncIterable = this.createStreamIterable(stream, request.callbacks);
      const durationMs = Date.now() - startTime;

      return createSuccess(asyncIterable, { provider: 'openai', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'STREAM_FAILED', message },
        { provider: 'openai', durationMs }
      );
    }
  }

  private createStreamIterable(
    stream: AsyncIterable<OpenAIStreamChunk>,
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

  private convertMessages(messages: readonly Message[], systemPrompt?: string): OpenAIMessage[] {
    const result: OpenAIMessage[] = [];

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
