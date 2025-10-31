import rateLimit from 'express-rate-limit';
import { log as logger } from '../utils/logger';

/**
 * SECURITY: Rate limiting middleware to prevent brute-force attacks
 * 
 * Two-layer protection:
 * 1. IP-based rate limiting (prevents attacks from single IP)
 * 2. Account-based lockout (prevents distributed attacks on single account)
 */

// Environment variable configuration with defaults
const LOGIN_RATE_LIMIT_WINDOW_MS = parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || '60000'); // 1 minute
const LOGIN_RATE_LIMIT_MAX = parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '3'); // 3 requests

const CSRF_RATE_LIMIT_WINDOW_MS = parseInt(process.env.CSRF_RATE_LIMIT_WINDOW_MS || '60000'); // 1 minute
const CSRF_RATE_LIMIT_MAX = parseInt(process.env.CSRF_RATE_LIMIT_MAX || '10'); // 10 requests

const PUBLIC_RATE_LIMIT_WINDOW_MS = parseInt(process.env.PUBLIC_RATE_LIMIT_WINDOW_MS || '60000'); // 1 minute
const PUBLIC_RATE_LIMIT_MAX = parseInt(process.env.PUBLIC_RATE_LIMIT_MAX || '5'); // 5 requests

// Rate limiter for login endpoint - STRICT per IP
// Default: 3 attempts per minute per IP address
export const loginRateLimiter = rateLimit({
  windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
  max: LOGIN_RATE_LIMIT_MAX,
  message: 'Too many login attempts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// Rate limiter for CSRF token endpoint
// Default: 10 requests per minute per IP address
export const csrfTokenRateLimiter = rateLimit({
  windowMs: CSRF_RATE_LIMIT_WINDOW_MS,
  max: CSRF_RATE_LIMIT_MAX,
  message: 'Too many CSRF token requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for public endpoints (budget sharing, etc.)
// Default: 5 requests per minute per IP address
export const publicRateLimiter = rateLimit({
  windowMs: PUBLIC_RATE_LIMIT_WINDOW_MS,
  max: PUBLIC_RATE_LIMIT_MAX,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for authentication endpoints (login, register) - LEGACY, use loginRateLimiter instead
// Limits: 5 attempts per 15 minutes per IP address
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many login attempts from this IP, please try again after 15 minutes.',
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skipSuccessfulRequests: false, // Count successful requests
});

// General API rate limiter (prevents DoS attacks)
// Limits: 100 requests per 15 minutes per IP address
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for static assets
    return req.path.startsWith('/assets') || 
           req.path.startsWith('/src') ||
           req.path === '/';
  },
});

/**
 * SECURITY: Account-level lockout system
 * 
 * Prevents distributed brute-force attacks by locking accounts
 * after too many failed login attempts, regardless of IP address.
 */

interface LockoutEntry {
  failedAttempts: number;
  lockedUntil: number | null;
  lastAttempt: number;
}

// In-memory storage for account lockouts
// TODO: For production scalability, consider moving to Redis or database
const lockoutMap = new Map<string, LockoutEntry>();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

// Cleanup old entries every hour to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  const keysToDelete: string[] = [];
  
  lockoutMap.forEach((entry, username) => {
    // Remove entries older than 2 hours with no recent activity
    if (now - entry.lastAttempt > 2 * 60 * 60 * 1000) {
      keysToDelete.push(username);
    }
  });
  
  keysToDelete.forEach(key => lockoutMap.delete(key));
  
  if (keysToDelete.length > 0) {
    logger.info('SECURITY: Cleaned up old lockout entries', { count: keysToDelete.length });
  }
}, CLEANUP_INTERVAL_MS);

/**
 * Check if an account is locked
 */
export function checkAccountLockout(username: string): {
  isLocked: boolean;
  message?: string;
  remainingTime?: number;
} {
  const entry = lockoutMap.get(username);
  
  if (!entry || !entry.lockedUntil) {
    return { isLocked: false };
  }
  
  const now = Date.now();
  
  if (now < entry.lockedUntil) {
    const remainingMinutes = Math.ceil((entry.lockedUntil - now) / 60000);
    return {
      isLocked: true,
      message: `Account temporarily locked due to too many failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
      remainingTime: entry.lockedUntil - now,
    };
  }
  
  // Lockout expired, reset entry
  lockoutMap.delete(username);
  return { isLocked: false };
}

/**
 * Record a failed login attempt
 */
export function recordFailedLogin(username: string): void {
  const now = Date.now();
  const entry = lockoutMap.get(username) || {
    failedAttempts: 0,
    lockedUntil: null,
    lastAttempt: now,
  };
  
  entry.failedAttempts += 1;
  entry.lastAttempt = now;
  
  if (entry.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_DURATION_MS;
    logger.warn('SECURITY: Account locked', { username, failedAttempts: entry.failedAttempts });
  }
  
  lockoutMap.set(username, entry);
}

/**
 * Reset failed login attempts on successful login
 */
export function resetFailedLogins(username: string): void {
  lockoutMap.delete(username);
}

/**
 * Get current lockout stats (for monitoring/debugging)
 */
export function getLockoutStats() {
  const now = Date.now();
  let totalLocked = 0;
  let totalTracked = lockoutMap.size;
  
  lockoutMap.forEach(entry => {
    if (entry.lockedUntil && now < entry.lockedUntil) {
      totalLocked += 1;
    }
  });
  
  return {
    totalTracked,
    totalLocked,
    activeEntries: lockoutMap.size,
  };
}
