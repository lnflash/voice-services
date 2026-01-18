# @lnflash/voice-services-stt

Speech-to-Text providers for voice-services.

## Installation

```bash
pnpm add @lnflash/voice-services-stt
```

## Available Providers

| Provider | ID | Tier | Notes |
|----------|------|------|-------|
| OpenAI Whisper | `whisper` | Paid | High-accuracy transcription |
| Browser Native | `browser-native` | Free | Built-in Web Speech API |

## Basic Usage

```typescript
import { STTFactory } from '@lnflash/voice-services-stt';

const factory = new STTFactory();
const stt = factory.create('whisper', {
  apiKey: process.env.OPENAI_API_KEY,
});

await stt.initialize({ apiKey: process.env.OPENAI_API_KEY });

const result = await stt.transcribe({
  audio: {
    data: audioBuffer,
    encoding: { format: 'mp3', sampleRate: 44100, channels: 1 },
    mimeType: 'audio/mpeg',
  },
});

if (result.success) {
  console.log(result.data.text);       // Transcribed text
  console.log(result.data.confidence); // 0.0 - 1.0
  console.log(result.data.language);   // Detected language
}

await stt.dispose();
```

## Browser Native (Free)

```typescript
const stt = factory.create('browser-native', {});
await stt.initialize({});

// Uses Web Speech API - requires user permission
const result = await stt.transcribe({ audio: audioData });
```

## STTWithFallback

Automatically fall back to alternative providers:

```typescript
import { STTWithFallback } from '@lnflash/voice-services-stt';

const stt = new STTWithFallback();
await stt.initialize({
  options: {
    providers: [
      { id: 'whisper', config: { apiKey: '...' } },
      { id: 'browser-native', config: {} },
    ],
  },
});

// Tries Whisper first, falls back to browser-native
const result = await stt.transcribe({ audio: audioData });
```

## Links

- [Main Repository](../../README.md)
