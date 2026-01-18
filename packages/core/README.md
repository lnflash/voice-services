# @lnflash/voice-services-core

Core types, interfaces, and utilities for the voice-services monorepo.

## Installation

```bash
pnpm add @lnflash/voice-services-core
```

## What's Included

- **Types** - AudioData, Voice, Message, ProviderResult, TokenUsage
- **Interfaces** - ITTSProvider, ISTTProvider, IAIProvider, IStorageAdapter
- **Branded Types** - Type-safe wrappers for validated values
- **Helper Functions** - Result creation and type guards

## Branded Types

Branded types provide compile-time safety for validated values:

```typescript
import {
  createTemperature,
  createMaxTokens,
  createConfidence,
  createStorageKey,
  createTTL,
} from '@lnflash/voice-services-core';

// These throw if values are out of range
const temp = createTemperature(0.7);      // 0.0 - 2.0
const tokens = createMaxTokens(4096);     // 1 - 1,000,000
const confidence = createConfidence(0.95); // 0.0 - 1.0
const key = createStorageKey('user:123'); // non-empty string
const ttl = createTTL(3600000);           // positive number (ms)
```

## Result Helpers

```typescript
import {
  createSuccess,
  createError,
  isSuccess,
  isError,
} from '@lnflash/voice-services-core';

// Create results
const success = createSuccess({ content: 'Hello' }, { durationMs: 100 });
const error = createError({ code: 'TIMEOUT', message: 'Request timed out' });

// Type guards
if (isSuccess(result)) {
  console.log(result.data);
}
if (isError(result)) {
  console.log(result.error.code);
}
```

## Audio Helpers

```typescript
import {
  createAudioData,
  getMimeType,
  isValidSampleRate,
  isValidAudioFormat,
} from '@lnflash/voice-services-core';

const audio = createAudioData(arrayBuffer); // Creates AudioData with default encoding
const mime = getMimeType('mp3'); // 'audio/mpeg'
```

## Links

- [Main Repository](../../README.md)
- [GitHub](https://github.com/lnflash/voice-services)
