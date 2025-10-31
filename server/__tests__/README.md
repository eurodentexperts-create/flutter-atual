# Unit Tests - GSA Automotive

## Overview

Comprehensive unit tests for critical application flows following Sprint 2 requirements.

## Test Coverage

### 1. Authentication Tests (`auth.test.ts`)
✅ Login with valid credentials  
✅ Login with invalid credentials  
✅ Refresh token valid flow  
✅ Refresh token expired rejection  
✅ Logout with valid token  
✅ Logout all devices  
✅ Token rotation (security)  
✅ Race condition prevention  

**Total: 25+ test cases**

### 2. Upload Tests (`cloudinary.test.ts`)
✅ Valid image upload (JPEG, PNG, WebP, HEIC)  
✅ File size validation (>10MB rejection)  
✅ Non-image file rejection  
✅ Magic bytes validation (security-critical)  
✅ Image compression and optimization  
✅ Cloudinary folder organization  
✅ Error handling  

**Total: 30+ test cases**

### 3. Service Orders Tests (`service-orders.test.ts`)
✅ Create valid service order  
✅ List orders with pagination  
✅ Update order status  
✅ Filter by technician, client, status, date  
✅ Required field validation  
✅ Database integration tests  
✅ Business logic validation  

**Total: 35+ test cases**

## Running Tests

### Local Development

```bash
# Run all tests
bun vitest

# Run with coverage
bun vitest --coverage

# Run specific test file
bun vitest auth.test.ts

# Watch mode
bun vitest --watch

# UI mode
bun vitest --ui
```

### CI/CD

Tests run automatically on:
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`

See `.github/workflows/tests.yml` for CI configuration.

## Test Structure

All tests follow the AAA pattern:
- **Arrange**: Setup test data and mocks
- **Act**: Execute the function/method being tested
- **Assert**: Verify the expected outcome

## Mocks

### Database Mock (`mocks/database.mock.ts`)
In-memory database implementation for isolated testing.

### Cloudinary Mock (`mocks/cloudinary.mock.ts`)
Mock Cloudinary API for upload testing without external dependencies.

## Coverage Thresholds

Minimum 80% coverage required for:
- Lines
- Statements
- Functions
- Branches

Coverage reports generated in `./coverage/` directory.

## Troubleshooting

### Worker Thread Issues (Bun Environment)
If you encounter "Unable to deserialize data" errors with Bun:

```bash
# Use Node.js instead of Bun for testing
node --loader tsx --test server/__tests__/**/*.test.ts

# Or use CI/CD environment which runs on Node.js
```

### Environment Variables
Tests require:
```bash
NODE_ENV=test
JWT_SECRET=test-secret-key
```

These are automatically set in CI/CD and test setup files.

## Test Independence

All tests are independent and can run in any order:
- Each test has its own setup/teardown
- Database mocks are reset between tests
- No shared state between test cases

## Security Testing

Tests include security-critical validations:
- Magic bytes validation (prevents file type spoofing)
- File size limits (prevents DoS attacks)
- JWT token expiration
- Refresh token rotation
- Rate limiting behavior
