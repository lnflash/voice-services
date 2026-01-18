import type {
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AIProviderId,
} from '../types/provider.types';

export type MessageRole = 'system' | 'user' | 'assistant';

export type Temperature = number & { readonly __brand: 'Temperature' };
export type TopP = number & { readonly __brand: 'TopP' };
export type MaxTokens = number & { readonly __brand: 'MaxTokens' };

export function createTemperature(value: number): Temperature {
  if (value < 0 || value > 2) {
    throw new RangeError('Temperature must be between 0 and 2, got ' + String(value));
  }
  return value as Temperature;
}

export function createTopP(value: number): TopP {
  if (value < 0 || value > 1) {
    throw new RangeError('TopP must be between 0 and 1, got ' + String(value));
  }
  return value as TopP;
}

export function createMaxTokens(value: number): MaxTokens {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError('MaxTokens must be a positive integer, got ' + String(value));
  }
  return value as MaxTokens;
}

export const DEFAULT_TEMPERATURE = 0.7 as Temperature;
export const DEFAULT_TOP_P = 1.0 as TopP;
export const DEFAULT_MAX_TOKENS = 4096 as MaxTokens;

export interface Message {
  role: MessageRole;
  content: string;
}

export interface AIRequest {
  messages: readonly Message[];
  systemPrompt?: string;
  maxTokens?: MaxTokens;
  temperature?: Temperature;
  topP?: TopP;
  stopSequences?: readonly string[];
}

export interface AIStreamCallbacks {
  onToken: (token: string) => void;
  onError?: (error: Error) => void;
  onComplete?: () => void;
}

export interface AIStreamRequest extends AIRequest {
  callbacks: AIStreamCallbacks;
}

export type FinishReason = 'stop' | 'length' | 'error';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface AIResponse {
  content: string;
  finishReason: FinishReason;
  usage?: TokenUsage;
  model?: string;
}

export interface IAIProvider {
  readonly info: ProviderInfo;

  initialize(config: Readonly<ProviderConfig>): Promise<void>;

  chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>>;

  chatStream?(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>>;

  isAvailable(): boolean;

  dispose(): Promise<void>;
}

export interface AIProviderFactory {
  create(providerId: AIProviderId, config: Readonly<ProviderConfig>): IAIProvider;
  getAvailableProviders(): readonly ProviderInfo[];
}
