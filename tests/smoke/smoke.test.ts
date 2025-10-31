import { describe, it, expect, beforeAll } from 'vitest';

/**
 * ================================
 * GSA AUTOMOTIVE - SMOKE TESTS
 * ================================
 * Testes pós-deploy para verificar endpoints críticos
 * Tempo máximo: <30s
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const TIMEOUT = 10000; // 10s timeout per test

describe('Smoke Tests - API Health', () => {
  it('GET /health → 200 OK', async () => {
    const response = await fetch(`${BASE_URL}/health`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(200);
    
    const data = await response.json();
    expect(data).toBeDefined();
  }, TIMEOUT);

  it('GET /api/health → 200 OK (alternative endpoint)', async () => {
    const response = await fetch(`${BASE_URL}/api/health`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    // Either 200 or 404 is acceptable (endpoint may not exist)
    expect([200, 404]).toContain(response.status);
  }, TIMEOUT);
});

describe('Smoke Tests - Authentication', () => {
  it('POST /api/auth/login → 401 (sem credenciais)', async () => {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(TIMEOUT),
    });

    // Should return 400 or 401 for invalid/missing credentials
    expect([400, 401]).toContain(response.status);
  }, TIMEOUT);

  it('POST /api/login → 400/401 (credenciais inválidas)', async () => {
    const response = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'invalid_user_xyz_123',
        password: 'invalid_pass_xyz_123',
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });

    // Should reject invalid credentials
    expect([400, 401]).toContain(response.status);
  }, TIMEOUT);
});

describe('Smoke Tests - CSRF Protection', () => {
  it('GET /api/csrf-token → 200', async () => {
    const response = await fetch(`${BASE_URL}/api/csrf-token`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(200);
    
    const data = await response.json();
    expect(data).toBeDefined();
    expect(data.csrfToken).toBeDefined();
    expect(typeof data.csrfToken).toBe('string');
    expect(data.csrfToken.length).toBeGreaterThan(0);
  }, TIMEOUT);
});

describe('Smoke Tests - Protected Endpoints', () => {
  it('GET /api/dashboard-stats → 401 (não autenticado)', async () => {
    const response = await fetch(`${BASE_URL}/api/dashboard-stats`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    // Should require authentication
    expect(response.status).toBe(401);
    
    const data = await response.json();
    expect(data).toBeDefined();
    expect(data.message).toMatch(/not authenticated|unauthorized/i);
  }, TIMEOUT);

  it('GET /api/user → 401 (não autenticado)', async () => {
    const response = await fetch(`${BASE_URL}/api/user`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(401);
  }, TIMEOUT);

  it('GET /api/service-orders → 401 (não autenticado)', async () => {
    const response = await fetch(`${BASE_URL}/api/service-orders`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(401);
  }, TIMEOUT);

  it('GET /api/clients → 401 (não autenticado)', async () => {
    const response = await fetch(`${BASE_URL}/api/clients`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(401);
  }, TIMEOUT);
});

describe('Smoke Tests - Static Assets', () => {
  it('GET / → 200 (frontend loads)', async () => {
    const response = await fetch(`${BASE_URL}/`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/html/i);
  }, TIMEOUT);
});

describe('Smoke Tests - Error Handling', () => {
  it('GET /api/nonexistent-endpoint → 404', async () => {
    const response = await fetch(`${BASE_URL}/api/nonexistent-endpoint-xyz-123`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });

    expect(response.status).toBe(404);
  }, TIMEOUT);

  it('POST /api/invalid-method → 404/405', async () => {
    const response = await fetch(`${BASE_URL}/api/health`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(TIMEOUT),
    });

    // Either 404 or 405 Method Not Allowed
    expect([404, 405]).toContain(response.status);
  }, TIMEOUT);
});
