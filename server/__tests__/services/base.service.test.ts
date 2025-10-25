import { describe, it, expect } from 'vitest';
import { BaseService } from '../../services/base.service';

// Create a test class that extends BaseService
class TestService extends BaseService {
  // Expose the protected method for testing
  public testSanitizeUpdate<T extends Record<string, any>>(data: Partial<T>): Partial<T> | undefined {
    return this.sanitizeUpdate(data);
  }
}

describe('BaseService.sanitizeUpdate', () => {
  const testService = new TestService();

  it('should remove undefined fields from update data', () => {
    const updateData = {
      name: 'John',
      age: undefined,
      email: 'john@example.com',
      phone: undefined,
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      name: 'John',
      email: 'john@example.com',
    });
  });

  it('should preserve null values (only remove undefined)', () => {
    const updateData = {
      name: 'Jane',
      age: null,
      email: undefined,
      phone: '123456',
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      name: 'Jane',
      age: null,
      phone: '123456',
    });
  });

  it('should return undefined when all fields are undefined', () => {
    const updateData = {
      name: undefined,
      age: undefined,
      email: undefined,
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toBeUndefined();
  });

  it('should preserve empty strings (not remove them)', () => {
    const updateData = {
      name: '',
      age: undefined,
      email: 'test@test.com',
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      name: '',
      email: 'test@test.com',
    });
  });

  it('should preserve zero values', () => {
    const updateData = {
      count: 0,
      price: undefined,
      stock: 0,
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      count: 0,
      stock: 0,
    });
  });

  it('should preserve false boolean values', () => {
    const updateData = {
      isActive: false,
      isDeleted: undefined,
      isVerified: true,
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      isActive: false,
      isVerified: true,
    });
  });

  it('should handle complex objects with nested undefined values', () => {
    const updateData = {
      user: 'John',
      settings: { theme: 'dark', language: undefined },
      metadata: undefined,
      tags: ['tag1', 'tag2'],
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      user: 'John',
      settings: { theme: 'dark', language: undefined }, // Nested objects not deeply sanitized
      tags: ['tag1', 'tag2'],
    });
  });

  it('should preserve arrays including empty arrays', () => {
    const updateData = {
      tags: [],
      categories: undefined,
      items: ['item1', 'item2'],
    };

    const result = testService.testSanitizeUpdate(updateData);

    expect(result).toEqual({
      tags: [],
      items: ['item1', 'item2'],
    });
  });
});
