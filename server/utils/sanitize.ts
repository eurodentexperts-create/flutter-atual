/**
 * SECURITY: Input sanitization utilities
 * 
 * NOTE: Query parameter sanitization has been REMOVED as it was causing regressions.
 * Security is now handled by:
 * - Zod schemas for input validation
 * - Drizzle ORM prepared statements (SQL injection protection)
 * - Output encoding on frontend (XSS protection)
 * - CSRF tokens for state-changing requests
 * - Rate limiting for DoS prevention
 * 
 * Only numeric and boolean parameter utilities are kept for convenience.
 */

/**
 * Validate and sanitize numeric query parameters
 * 
 * @param value - Value to validate
 * @param defaultValue - Default value if invalid
 * @returns Validated number or default
 */
export function sanitizeNumericParam(value: any, defaultValue: number = 0): number {
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  
  const num = Number(value);
  
  // Check for NaN, Infinity, and other invalid numbers
  if (!Number.isFinite(num)) {
    return defaultValue;
  }
  
  return num;
}

/**
 * Validate and sanitize boolean query parameters
 * 
 * @param value - Value to validate
 * @param defaultValue - Default value if invalid
 * @returns Validated boolean or default
 */
export function sanitizeBooleanParam(value: any, defaultValue: boolean = false): boolean {
  if (value === null || value === undefined) {
    return defaultValue;
  }
  
  // Handle string representations
  if (typeof value === 'string') {
    const lower = value.toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'yes') return true;
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
  }
  
  return Boolean(value);
}

