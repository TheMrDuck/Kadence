import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        '**/tests/integration/**',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData*',
      ],
    },
    include: [
        'tests/unit/**/*.test.ts'
    ],
    globals: true,
    testTimeout: 10000,
    hookTimeout: 10000,
    clearMocks: true,
    restoreMocks: true,
    mockReset: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      '@/lib': fileURLToPath(new URL('../lib', import.meta.url)),
      '@/app': fileURLToPath(new URL('../app', import.meta.url)),
    },
  },
});
