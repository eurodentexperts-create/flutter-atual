# Testing Guide - GSA Automotive Management System

## 🧪 Regression Test Suite

This project includes a comprehensive regression test suite to prevent critical bugs from reoccurring, specifically the **data preservation bug** where undefined fields in partial updates would overwrite existing database records.

## 📋 Test Structure

### Test Files

1. **`server/__tests__/setup.ts`**
   - Test environment configuration
   - Setup and teardown hooks

2. **`server/__tests__/services/base.service.test.ts`**
   - Unit tests for `BaseService.sanitizeUpdate()` method
   - Validates removal of undefined fields
   - Tests edge cases (null, empty strings, zeros, booleans, arrays)

3. **`server/__tests__/services/data-preservation.test.ts`**
   - Regression tests for the critical data loss bug
   - Tests all 8 affected services (Budget, ServiceOrder, User, PaymentRequest, Invoice, CompanySettings, Client, Schedule)
   - Real-world scenario testing (web client, Flutter app, API routes)

## 🚀 Running Tests

### Option 1: Using the test script (Recommended)

```bash
./run-tests.sh
```

### Option 2: Using bun directly

```bash
bun run vitest run server/__tests__
```

### Option 3: Running specific test files

```bash
# Run only BaseService tests
bun run vitest run server/__tests__/services/base.service.test.ts

# Run only data preservation tests
bun run vitest run server/__tests__/services/data-preservation.test.ts
```

### Option 4: Watch mode (for development)

```bash
bun run vitest watch server/__tests__
```

## 📊 Test Coverage

The test suite covers:

### ✅ BaseService.sanitizeUpdate() (8 tests)
- Removes undefined fields
- Preserves null values
- Preserves empty strings
- Preserves zero values
- Preserves false boolean values
- Handles complex objects
- Preserves arrays (including empty arrays)
- Returns undefined when all fields are undefined

### ✅ Data Preservation Scenarios (15+ tests)
- **Budget**: Images and vehicleImage preservation
- **User**: fiscalData and clientAccess preservation
- **Service Order**: Images preservation
- **Payment Request**: Description and amount preservation
- **Invoice**: serviceOrderIds and metadata preservation
- **Company Settings**: Logo and branding preservation
- **Client**: All client data fields preservation
- **Schedule**: All schedule data fields preservation

### ✅ Real-World Scenarios
- Web client status updates
- Flutter app partial updates
- Sequential partial updates
- Edge cases (null vs undefined, empty values, zero/false)

## 🐛 Bug Context

### The Original Bug

When updating records with partial data (e.g., changing only the status field), any field not included in the update payload would have an `undefined` value. Drizzle ORM would interpret this as `NULL` and overwrite existing database values, causing **permanent data loss**.

**Example:**
```typescript
// User changes budget status on the web
const updateData = {
  status: 'approved',
  images: undefined,      // ❌ Would delete all images!
  vehicleImage: undefined // ❌ Would delete vehicle image!
};

// Before fix: All images lost ❌
// After fix: Only status updated ✅
```

### The Fix

**Two-layer protection:**

1. **Service Layer** (`BaseService.sanitizeUpdate()`)
   ```typescript
   protected sanitizeUpdate<T extends Record<string, any>>(
     data: Partial<T>
   ): Partial<T> | undefined {
     const sanitized = Object.fromEntries(
       Object.entries(data).filter(([_, value]) => value !== undefined)
     ) as Partial<T>;
     
     return Object.keys(sanitized).length > 0 ? sanitized : undefined;
   }
   ```

2. **Route Layer** (in `server/routes.ts`)
   - All PATCH endpoints sanitize request body before calling service methods

### Services Protected

All 8 services with update methods now use `sanitizeUpdate()`:

1. ✅ BudgetService
2. ✅ ServiceOrderService  
3. ✅ UserService
4. ✅ PaymentRequestService
5. ✅ InvoiceService
6. ✅ CompanySettingsService
7. ✅ ClientService
8. ✅ ScheduleService

## 📝 Writing New Tests

When adding new features, follow these patterns:

### Pattern 1: Service Method Tests
```typescript
describe('MyService', () => {
  it('should preserve critical data fields', () => {
    const updateData = {
      newField: 'value',
      criticalField: undefined, // Should be removed
    };
    
    const sanitized = service.sanitizeUpdate(updateData);
    
    expect(sanitized).not.toHaveProperty('criticalField');
  });
});
```

### Pattern 2: Real-World Scenario Tests
```typescript
it('Should preserve X when updating Y', () => {
  const existingRecord = { /* full record */ };
  const partialUpdate = { 
    y: 'new value',
    x: undefined // Should not delete X
  };
  
  const sanitized = sanitizeUpdate(partialUpdate);
  
  expect(sanitized).toEqual({ y: 'new value' });
  expect(sanitized).not.toHaveProperty('x');
});
```

## 🔍 Continuous Integration

Currently, tests can be run manually. Future improvements:

- [ ] Add tests to GitHub Actions CI/CD pipeline
- [ ] Automated testing on every commit
- [ ] Pre-deployment test validation
- [ ] Coverage reporting

## 🎯 Test Philosophy

These tests serve as:

1. **Regression prevention** - Ensure fixed bugs don't return
2. **Documentation** - Explain expected behavior through examples  
3. **Safety net** - Catch breaking changes during refactoring
4. **Specification** - Define how the system should behave

## 📚 Additional Resources

- **Vitest Documentation**: https://vitest.dev/
- **Testing Best Practices**: See individual test files for examples
- **Bug Fix Details**: See `replit.md` for complete system architecture

---

**Last Updated**: October 25, 2025
**Test Count**: 23+ regression tests
**Coverage**: 8 critical services + BaseService
