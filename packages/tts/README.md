# @lnflash/voice-services-tts

Text-to-Speech providers for voice-services.

## Installation

```bash
pnpm add @lnflash/voice-services-tts
```

## Available Providers

| Provider | ID | Tier | Notes |
|----------|------|------|-------|
| ElevenLabs | `elevenlabs` | Paid | High-quality, realistic voices |
| Browser Native | `browser-native` | Free | Built-in Web Speech API |

## Basic Usage

```typescript
import { TTSFactory } from '@lnflash/voice-services-tts';

const factory = new TTSFactory();
const tts = factory.create('elevenlabs', {
  apiKey: process.env.ELEVENLABS_API_KEY,
});

await tts.initialize({ apiKey: process.env.ELEVENLABS_API_KEY });

const result = await tts.speak({ text: 'Hello, world!' });
if (result.success) {
  // result.data is AudioData
  console.log(result.data.mimeType); // 'audio/mpeg'
}

await tts.dispose();
```

## Browser Native (Free)

```typescript
const tts = factory.create('browser-native', {});
await tts.initialize({});

// Works in browsers without API keys
const result = await tts.speak({
  text: 'Hello from the browser!',
  language: 'en-US',
});
```

## TTSWithFallback

Automatically fall back to alternative providers:

```typescript
import { TTSWithFallback } from '@lnflash/voice-services-tts';

const tts = new TTSWithFallback();
await tts.initialize({
  options: {
    providers: [
      { id: 'elevenlabs', config: { apiKey: '...' } },
      { id: 'browser-native', config: {} },
    ],
  },
});

// Tries ElevenLabs first, falls back to browser-native
const result = await tts.speak({ text: 'Hello!' });
```

## Get Available Voices

```typescript
const result = await tts.getVoices();
if (result.success) {
  for (const voice of result.data) {
    console.log(voice.id, voice.name, voice.language);
  }
}
```

## Links

- [Main Repository](../../README.md)
