import type {
  ISTTProvider,
  STTRequest,
  STTTranscription,
  STTRealtimeRequest,
  RealtimeTranscriptionSession,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
} from '@lnflash/voice-services-core';
import { createError } from '@lnflash/voice-services-core';

export abstract class BaseSTTProvider implements ISTTProvider {
  abstract readonly info: ProviderInfo;
  protected config: ProviderConfig | null = null;
  protected initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    await Promise.resolve();
    this.config = { ...config };
    this.initialized = true;
  }

  abstract transcribe(request: Readonly<STTRequest>): Promise<ProviderResult<STTTranscription>>;

  startRealtimeTranscription?(
    request: Readonly<STTRealtimeRequest>
  ): Promise<RealtimeTranscriptionSession>;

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
}
