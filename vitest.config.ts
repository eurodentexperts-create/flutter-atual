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
    ],
    exclude: [
      'node_modules',
      'dist',
      'build',
      'ios',
      'android',
      'flutter_app',
      'client',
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
        'server/services/**/*.ts'
      ],
      exclude: [
        'node_modules/',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/dist/**',
        '**/build/**',
        'server/__tests__/**',
        'server/index.ts',
        'server/vite.ts',
        'server/db.ts',
      ],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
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
