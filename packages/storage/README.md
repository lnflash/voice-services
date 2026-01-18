# @lnflash/voice-services-storage

Storage adapters for voice-services conversation history and audio cache.

## Installation

```bash
pnpm add @lnflash/voice-services-storage
```

## Available Adapters

| Adapter | ID | Environment | Notes |
|---------|------|-------------|-------|
| Memory | `memory` | Any | In-memory, for testing/server |
| LocalStorage | `local-storage` | Browser | Persistent, small data |
| IndexedDB | `indexed-db` | Browser | Persistent, large data |

## Basic Usage

```typescript
import { StorageFactory } from '@lnflash/voice-services-storage';

const factory = new StorageFactory();
const storage = factory.create('memory');

await storage.initialize({});

// Basic CRUD
await storage.set('user:123', { name: 'Alice' });
const user = await storage.get('user:123');
const exists = await storage.has('user:123');
await storage.delete('user:123');
await storage.clear();
```

## TTL (Time-to-Live)

```typescript
import { createTTL } from '@lnflash/voice-services-core';

// Automatically expires after 1 hour
await storage.set('session:abc', sessionData, createTTL(3600000));

// Returns null after expiration
const session = await storage.get('session:abc');
```

## Pattern Matching

```typescript
// Get all keys matching a pattern
const userKeys = await storage.keys('user:*');
// ['user:123', 'user:456', 'user:789']

// Clear all matching keys
for (const key of userKeys) {
  await storage.delete(key);
}
```

## VoiceStorage (High-Level API)

```typescript
import { VoiceStorage } from '@lnflash/voice-services-storage';

const voiceStorage = new VoiceStorage();
await voiceStorage.initialize({ adapter: 'memory' });

// Conversation history
await voiceStorage.saveConversation('conv:1', messages);
const messages = await voiceStorage.getConversation('conv:1');
const allConvs = await voiceStorage.listConversations();

// Audio cache
await voiceStorage.cacheAudio('audio:1', audioData, ttl);
const audio = await voiceStorage.getAudio('audio:1');

await voiceStorage.dispose();
```

## Links

- [Main Repository](../../README.md)
