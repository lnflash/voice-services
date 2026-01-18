import type {
  ITTSProvider,
  TTSRequest,
  TTSStreamRequest,
  ProviderConfig,
  ProviderInfo,
  ProviderResult,
  AudioData,
  AudioStream,
  Voice,
} from '@lnflash/voice-services-core';
import { createError } from '@lnflash/voice-services-core';
import { cleanTextForTTS, truncateText } from '../utils/text-cleaner';

export abstract class BaseTTSProvider implements ITTSProvider {
  abstract readonly info: ProviderInfo;
  protected config: ProviderConfig | null = null;
  protected initialized = false;

  async initialize(config: Readonly<ProviderConfig>): Promise<void> {
    await Promise.resolve();
    this.config = { ...config };
    this.initialized = true;
  }

  abstract speak(request: Readonly<TTSRequest>): Promise<ProviderResult<AudioData>>;

  speakStream?(request: Readonly<TTSStreamRequest>): Promise<ProviderResult<AudioStream>>;

  abstract getVoices(): Promise<ProviderResult<readonly Voice[]>>;

  isAvailable(): boolean {
    return this.initialized;
  }

  async dispose(): Promise<void> {
    await Promise.resolve();
    this.initialized = false;
    this.config = null;
  }

  protected prepareText(text: string, maxLength: number): string {
    const cleaned = cleanTextForTTS(text);
    return truncateText(cleaned, maxLength);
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
