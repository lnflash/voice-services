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

const CLAUDE_CAPABILITIES: ProviderCapabilities = {
  streaming: true,
  realtime: false,
  browser: false,
  nodejs: true,
  languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru', 'ar', 'hi'],
  maxInputSize: 200000,
} as const;

const CLAUDE_INFO: ProviderInfo = {
  id: 'claude' as AIProviderId,
  name: 'Claude (Anthropic)',
  description: 'Advanced AI assistant with strong reasoning and safety capabilities',
  website: 'https://anthropic.com',
  capabilities: CLAUDE_CAPABILITIES,
  tier: 'paid',
  qualityRating: 5 as QualityRating,
} as const;

type ClaudeModel = 'claude-sonnet-4-20250514' | 'claude-3-5-sonnet-20241022' | 'claude-3-opus-20240229' | 'claude-3-haiku-20240307';

interface ClaudeOptions {
  model?: ClaudeModel;
}

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnthropicResponse {
  id: string;
  type: string;
  role: string;
  content: Array<{ type: string; text: string }>;
  model: string;
  stop_reason: string | null;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

interface AnthropicStreamEvent {
  type: string;
  delta?: { type: string; text?: string };
  message?: AnthropicResponse;
}

interface AnthropicClient {
  messages: {
    create: (params: {
      model: ClaudeModel;
      max_tokens: number;
      system?: string;
      messages: AnthropicMessage[];
      temperature?: number;
      top_p?: number;
      stop_sequences?: string[];
      stream?: boolean;
    }) => Promise<AnthropicResponse | AsyncIterable<AnthropicStreamEvent>>;
  };
}

export class ClaudeProvider extends BaseAIProvider {
  readonly info: ProviderInfo = CLAUDE_INFO;
  private client: AnthropicClient | null = null;
  private readonly options: ClaudeOptions = {
    model: 'claude-sonnet-4-20250514',
  };

  override async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    if (config.apiKey === undefined || config.apiKey === '') {
      throw new Error('Anthropic API key is required for Claude provider');
    }

    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk') as { default: new (opts: { apiKey: string }) => AnthropicClient };
      this.client = new Anthropic({
        apiKey: config.apiKey,
      });
    } catch {
      throw new Error('Anthropic SDK not found. Install it with: npm install @anthropic-ai/sdk');
    }

    if (config.options !== undefined) {
      const opts = config.options as Partial<ClaudeOptions>;
      if (opts.model !== undefined) {
        this.options.model = opts.model;
      }
    }

    await super.initialize(config);
  }

  async chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'Claude client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages);
      const systemPrompt = this.buildSystemPrompt(request.systemPrompt);

      const createParams: Parameters<typeof this.client.messages.create>[0] = {
        model: this.options.model ?? 'claude-sonnet-4-20250514',
        max_tokens: request.maxTokens ?? (DEFAULT_MAX_TOKENS as number),
        system: systemPrompt,
        messages,
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
      };
      if (request.topP !== undefined) {
        createParams.top_p = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        createParams.stop_sequences = [...request.stopSequences];
      }

      const response = await this.client.messages.create(createParams) as AnthropicResponse;

      const durationMs = Date.now() - startTime;

      const content = response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('');

      const finishReason = this.mapStopReason(response.stop_reason);
      const usage: TokenUsage = {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };

      const aiResponse: AIResponse = {
        content,
        finishReason,
        usage,
        model: response.model,
      };

      return createSuccess(aiResponse, { provider: 'claude', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'CHAT_FAILED', message },
        { provider: 'claude', durationMs }
      );
    }
  }

  override async chatStream(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>> {
    this.ensureInitialized();

    if (this.client === null) {
      return this.createErrorResult('NOT_INITIALIZED', 'Claude client not initialized');
    }

    const startTime = Date.now();

    try {
      const messages = this.convertMessages(request.messages);
      const systemPrompt = this.buildSystemPrompt(request.systemPrompt);

      const streamParams: Parameters<typeof this.client.messages.create>[0] = {
        model: this.options.model ?? 'claude-sonnet-4-20250514',
        max_tokens: request.maxTokens ?? (DEFAULT_MAX_TOKENS as number),
        system: systemPrompt,
        messages,
        temperature: request.temperature !== undefined ? (request.temperature as number) : (DEFAULT_TEMPERATURE as number),
        stream: true,
      };
      if (request.topP !== undefined) {
        streamParams.top_p = request.topP as number;
      }
      if (request.stopSequences !== undefined) {
        streamParams.stop_sequences = [...request.stopSequences];
      }

      const stream = await this.client.messages.create(streamParams) as AsyncIterable<AnthropicStreamEvent>;

      const asyncIterable = this.createStreamIterable(stream, request.callbacks);
      const durationMs = Date.now() - startTime;

      return createSuccess(asyncIterable, { provider: 'claude', durationMs });
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      return createError(
        { code: 'STREAM_FAILED', message },
        { provider: 'claude', durationMs }
      );
    }
  }

  private createStreamIterable(
    stream: AsyncIterable<AnthropicStreamEvent>,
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

              const event = result.value;
              if (event.type === 'content_block_delta' && event.delta?.text !== undefined) {
                const text = event.delta.text;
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

  private convertMessages(messages: readonly Message[]): AnthropicMessage[] {
    return messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));
  }

  private mapStopReason(reason: string | null): FinishReason {
    if (reason === 'end_turn' || reason === 'stop_sequence') {
      return 'stop';
    }
    if (reason === 'max_tokens') {
      return 'length';
    }
    return 'error';
  }

  override async dispose(): Promise<void> {
    this.client = null;
    await super.dispose();
  }
}
