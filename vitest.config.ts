import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/*/src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: [
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/index.ts',
        '**/types/*.ts',
        '**/interfaces/*.ts',
        '**/__tests__/**',
        '**/browser-native.provider.ts',
        '**/local-storage.adapter.ts',
        '**/indexed-db.adapter.ts',
        '**/claude.provider.ts',
        '**/gemini.provider.ts',
        '**/openai.provider.ts',
        '**/xai.provider.ts',
        '**/whisper.provider.ts',
        '**/elevenlabs.provider.ts',
      ],
    },
  },
});
