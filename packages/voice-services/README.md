# @lnflash/voice-services

Unified voice services package - the main entry point that brings TTS, STT, AI, and Storage together.

## Installation

```bash
pnpm add @lnflash/voice-services
```

## Quick Start

```typescript
import { VoiceService } from '@lnflash/voice-services';

const voice = new VoiceService({
  tts: 'elevenlabs',
  stt: 'whisper',
  ai: 'claude',
  storage: 'memory',
});

await voice.initialize({
  tts: { apiKey: process.env.ELEVENLABS_API_KEY },
  stt: { apiKey: process.env.OPENAI_API_KEY },
  ai: { apiKey: process.env.ANTHROPIC_API_KEY },
});

// Text to speech
const audioResult = await voice.speak('Hello, world!');

// Speech to text
const textResult = await voice.transcribe(audioData);

// AI chat with context
const chatResult = await voice.chat('What is the weather?', conversationHistory);

// Check status
console.log(voice.isInitialized());
console.log(voice.isAvailable());

// Clean up
await voice.dispose();
```

## ConversationOrchestrator

For full voice conversations with automatic context management:

```typescript
import { VoiceService, ConversationOrchestrator } from '@lnflash/voice-services';

const voice = new VoiceService();
await voice.initialize({ /* config */ });

const orchestrator = new ConversationOrchestrator(voice, {
  maxHistoryLength: 50,
  keepAudioInHistory: false,
  onTranscription: (t) => console.log('User said:', t.text),
  onResponse: (r) => console.log('AI said:', r.content),
  onAudio: (a) => playAudio(a),
  onError: (e) => console.error(e),
});

// Process voice input (transcribe -> chat -> speak)
const result = await orchestrator.processVoice(audioBuffer);

// Or process text directly
const result = await orchestrator.processText('Hello!');

// Get conversation state
const state = orchestrator.getState();
console.log(state.messages);

// Clear and start new conversation
orchestrator.clear();
```

## Configuration Options

```typescript
const voice = new VoiceService({
  tts: 'elevenlabs',           // 'elevenlabs' | 'browser-native'
  stt: 'whisper',              // 'whisper' | 'browser-native'
  ai: 'claude',                // 'claude' | 'gemini' | 'openai' | 'xai'
  storage: 'memory',           // 'memory' | 'local-storage' | 'indexed-db'
});
```

## Accessing Individual Providers

```typescript
const tts = voice.getTTS();    // ITTSProvider | null
const stt = voice.getSTT();    // ISTTProvider | null
const ai = voice.getAI();      // IAIProvider | null
const storage = voice.getStorage(); // IStorageAdapter | null
```

## Re-exports

This package re-exports all types from `@lnflash/voice-services-core`:

```typescript
import {
  createSuccess,
  createError,
  isSuccess,
  isError,
  createTemperature,
  // ... etc
} from '@lnflash/voice-services';
```

## Links

- [Main Repository](../../README.md)
- [@lnflash/voice-services-core](../core/README.md)
- [@lnflash/voice-services-tts](../tts/README.md)
- [@lnflash/voice-services-stt](../stt/README.md)
- [@lnflash/voice-services-ai](../ai/README.md)
- [@lnflash/voice-services-storage](../storage/README.md)
