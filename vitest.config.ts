import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./server/__tests__/setup.ts'],
    include: [
      'server/__tests__/**/*.test.ts',
      'server/__tests__/**/*.spec.ts',
      'tests/performance/**/*.test.ts',
      'client/src/__tests__/**/*.test.tsx',
      'client/src/__tests__/**/*.spec.tsx',
    ],
    exclude: [
      'node_modules',
      'dist',
      'build',
      'ios',
      'android',
      'flutter_app',
    ],
    testTimeout: 10000,
    hookTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: [
        'server/auth.ts',
        'server/cloudinary.ts',
        'server/routes.ts',
        'server/storage.ts',
        'server/storage-facade.ts',
        'server/middleware/**/*.ts',
        'server/services/**/*.ts',
        'client/src/modules/**/*.tsx',
        'client/src/components/**/*.tsx',
      ],
      exclude: [
        'node_modules/',
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.spec.ts',
        '**/*.spec.tsx',
        '**/dist/**',
        '**/build/**',
        'server/__tests__/**',
        'client/src/__tests__/**',
        'tests/**',
        'server/index.ts',
        'server/vite.ts',
        'server/db.ts',
        'client/src/App.tsx',
        'client/src/main.tsx',
      ],
      reportsDirectory: './coverage',
      thresholds: {
        // Backend thresholds (80%)
        'server/**/*.ts': {
          lines: 80,
          functions: 80,
          branches: 80,
          statements: 80,
        },
        // Frontend thresholds (70%)
        'client/src/**/*.tsx': {
          lines: 70,
          functions: 70,
          branches: 70,
          statements: 70,
        },
        // Overall thresholds
        lines: 75,
        functions: 75,
        branches: 75,
        statements: 75,
      },
    },
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, './shared'),
      '@': path.resolve(__dirname, './client/src'),
    },
  },
});
