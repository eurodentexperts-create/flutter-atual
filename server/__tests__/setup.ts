import { beforeAll, afterAll, afterEach } from 'vitest';

// Test database setup
let testDb: any;

beforeAll(async () => {
  console.log('🧪 Setting up test environment...');
});

afterEach(async () => {
  // Clean up after each test
});

afterAll(async () => {
  console.log('🧪 Cleaning up test environment...');
});

export { testDb };
