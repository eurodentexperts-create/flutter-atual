/**
 * SECURITY: Log sanitization utility
 * 
 * Prevents sensitive data (passwords, tokens, secrets) from being logged.
 * This prevents credential leakage in monitoring systems, log aggregators,
 * and terminal output.
 */

// List of field names that should be redacted from logs
const SENSITIVE_FIELDS = [
  'password',
  'passwordConfirm',
  'currentPassword',
  'newPassword',
  'accessToken',
  'refreshToken',
  'token',
  'hash',
  'secret',
  'authorization',
  'cookie',
  'sessionId',
  'apiKey',
  'privateKey',
  'clientSecret',
];

/**
 * Recursively sanitize an object by redacting sensitive fields
 */
export function sanitizeForLog(obj: any): any {
  // Handle null/undefined
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  // Handle primitives
  if (typeof obj !== 'object') {
    return obj;
  }
  
  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForLog(item));
  }
  
  // Handle objects
  const sanitized: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase();
    
    // Check if this is a sensitive field
    const isSensitive = SENSITIVE_FIELDS.some(field => 
      lowerKey.includes(field.toLowerCase())
    );
    
    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeForLog(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

/**
 * Sanitize a string that might contain sensitive data
 * Useful for sanitizing raw request/response strings
 */
export function sanitizeString(str: string): string {
  if (!str) return str;
  
  // Redact JWT tokens (Bearer tokens)
  str = str.replace(/Bearer\s+[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/gi, 'Bearer [REDACTED]');
  
  // Redact common password patterns in query strings or JSON
  str = str.replace(/"password"\s*:\s*"[^"]+"/gi, '"password":"[REDACTED]"');
  str = str.replace(/password=[^&\s]+/gi, 'password=[REDACTED]');
  
  // Redact token patterns
  str = str.replace(/"token"\s*:\s*"[^"]+"/gi, '"token":"[REDACTED]"');
  str = str.replace(/token=[^&\s]+/gi, 'token=[REDACTED]');
  
  return str;
}

/**
 * Create a safe log message by sanitizing both message and data
 */
export function createSafeLogMessage(message: string, data?: any): string {
  let logMessage = sanitizeString(message);
  
  if (data) {
    const sanitizedData = sanitizeForLog(data);
    logMessage += ` :: ${JSON.stringify(sanitizedData)}`;
  }
  
  return logMessage;
}
