# @lnflash/voice-services-ai

AI chat providers for voice-services.

## Installation

```bash
pnpm add @lnflash/voice-services-ai
```

## Available Providers

| Provider | ID | Notes |
|----------|------|-------|
| Claude (Anthropic) | `claude` | Strong reasoning, safety-focused |
| Gemini (Google) | `gemini` | Multimodal capabilities |
| OpenAI | `openai` | GPT models |
| xAI | `xai` | Grok models |

## Basic Usage

```typescript
import { AIFactory } from '@lnflash/voice-services-ai';

const factory = new AIFactory();
const ai = factory.create('claude', {
  apiKey: process.env.ANTHROPIC_API_KEY,
});

await ai.initialize({ apiKey: process.env.ANTHROPIC_API_KEY });

const result = await ai.chat({
  messages: [{ role: 'user', content: 'What is the capital of France?' }],
  systemPrompt: 'You are a helpful assistant.',
  temperature: 0.7,
  maxTokens: 1024,
});

if (result.success) {
  console.log(result.data.content);      // Response text
  console.log(result.data.finishReason); // 'stop', 'length', etc.
  console.log(result.data.usage);        // Token usage
}

await ai.dispose();
```

## Streaming

All providers support streaming responses:

```typescript
const result = await ai.chatStream({
  messages: [{ role: 'user', content: 'Write a short story.' }],
  callbacks: {
    onToken: (token) => process.stdout.write(token),
    onComplete: () => console.log('\nDone!'),
    onError: (err) => console.error(err),
  },
});

if (result.success) {
  for await (const chunk of result.data) {
    // Already handled by onToken callback
  }
}
```

## AIWithFallback

Automatically fall back to alternative providers:

```typescript
import { AIWithFallback } from '@lnflash/voice-services-ai';

const ai = new AIWithFallback();
await ai.initialize({
  options: {
    providers: [
      { id: 'claude', config: { apiKey: '...' } },
      { id: 'openai', config: { apiKey: '...' } },
    ],
  },
});

// Tries Claude first, falls back to OpenAI
const result = await ai.chat({ messages: [...] });
```

## Provider Options

```typescript
// Claude with specific model
const ai = factory.create('claude', {
  apiKey: '...',
  options: { model: 'claude-3-opus-20240229' },
});

// OpenAI with specific model
const ai = factory.create('openai', {
  apiKey: '...',
  options: { model: 'gpt-4-turbo' },
});
```

## Links

- [Main Repository](../../README.md)
