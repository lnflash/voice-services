import type {
  IAIProvider,
  AIRequest,
  AIResponse,
  AIStreamRequest,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
} from '@lnflash/voice-services-core';
import { createError } from '@lnflash/voice-services-core';

export abstract class BaseAIProvider implements IAIProvider {
  abstract readonly info: ProviderInfo;
  protected config: ProviderConfig | null = null;
  protected initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    await Promise.resolve();
    this.config = { ...config };
    this.initialized = true;
  }

  abstract chat(request: Readonly<AIRequest>): Promise<ProviderResult<AIResponse>>;

  chatStream?(request: Readonly<AIStreamRequest>): Promise<ProviderResult<AsyncIterable<string>>>;

  isAvailable(): boolean {
    return this.initialized;
  }

  async dispose(): Promise<void> {
    await Promise.resolve();
    this.initialized = false;
    this.config = null;
  }

  protected ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('Provider not initialized. Call initialize() first.');
    }
  }

  protected createErrorResult<T>(code: string, message: string): ProviderResult<T> {
    return createError({ code, message });
  }

  protected buildSystemPrompt(systemPrompt?: string): string {
    if (systemPrompt !== undefined) {
      return systemPrompt;
    }
    return 'You are a helpful AI assistant.';
  }
}
