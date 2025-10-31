/**
 * SPRINT 2.3: Token Lock System - Race Condition Prevention
 * 
 * In-memory locking mechanism to prevent race conditions in refresh token flow.
 * Ensures only one refresh operation per token at a time.
 * 
 * Features:
 * - Per-token locking (using token as key)
 * - Automatic timeout (5s) to prevent deadlocks
 * - Automatic cleanup after completion
 * - Winston logging for debugging
 */

import { log as logger } from './logger';

// In-memory lock storage: token -> Promise
const tokenLocks = new Map<string, Promise<any>>();

// Lock metadata for cleanup and monitoring
interface LockMetadata {
  tokenId: string;
  startTime: number;
  timeoutId: NodeJS.Timeout;
}

const lockMetadata = new Map<string, LockMetadata>();

// Configuration
const LOCK_TIMEOUT_MS = 5000; // 5 seconds max lock time

/**
 * Execute a function with a lock on a specific token
 * Prevents concurrent operations on the same token
 * 
 * @param tokenId - The token to lock on (refresh token)
 * @param fn - The async function to execute while holding the lock
 * @returns Promise resolving to the function's return value
 * @throws Error if timeout occurs or function fails
 */
export async function withTokenLock<T>(
  tokenId: string,
  fn: () => Promise<T>
): Promise<T> {
  // Hash token for logging (don't log full token)
  const tokenHash = tokenId.substring(0, 8) + '...';
  
  // Check if there's already a lock for this token
  // CRITICAL: Return the existing promise directly to ensure all concurrent
  // requests get the same result (same tokens). This prevents:
  // 1. Multiple token generation
  // 2. Race conditions
  // 3. Inconsistent state
  if (tokenLocks.has(tokenId)) {
    logger.info('[TokenLock] Lock already exists, returning cached promise', { tokenHash });
    
    // Return the existing promise - all concurrent requests get the same result
    return tokenLocks.get(tokenId)!;
  }
  
  // Create timeout promise that rejects after LOCK_TIMEOUT_MS
  const timeoutPromise = new Promise<never>((_, reject) => {
    const timeoutId = setTimeout(() => {
      logger.error('[TokenLock] Lock timeout - possible deadlock', { 
        tokenHash, 
        timeoutMs: LOCK_TIMEOUT_MS 
      });
      
      // Clean up lock on timeout
      tokenLocks.delete(tokenId);
      lockMetadata.delete(tokenId);
      
      reject(new Error(`Token lock timeout after ${LOCK_TIMEOUT_MS}ms`));
    }, LOCK_TIMEOUT_MS);
    
    // Store timeout ID for cleanup
    lockMetadata.set(tokenId, {
      tokenId,
      startTime: Date.now(),
      timeoutId,
    });
  });
  
  // Create the actual work promise
  const workPromise = (async () => {
    try {
      logger.debug('[TokenLock] Acquiring lock', { tokenHash });
      
      const result = await fn();
      
      const duration = Date.now() - (lockMetadata.get(tokenId)?.startTime || Date.now());
      logger.debug('[TokenLock] Lock completed successfully', { 
        tokenHash, 
        durationMs: duration 
      });
      
      return result;
    } catch (error) {
      const duration = Date.now() - (lockMetadata.get(tokenId)?.startTime || Date.now());
      logger.error('[TokenLock] Lock function failed', { 
        tokenHash, 
        durationMs: duration,
        error: error instanceof Error ? error.message : String(error) 
      });
      throw error;
    } finally {
      // Clean up lock and metadata
      const metadata = lockMetadata.get(tokenId);
      if (metadata) {
        clearTimeout(metadata.timeoutId);
        lockMetadata.delete(tokenId);
      }
      tokenLocks.delete(tokenId);
      
      logger.debug('[TokenLock] Lock released', { tokenHash });
    }
  })();
  
  // Store the work promise as the lock
  tokenLocks.set(tokenId, workPromise);
  
  // Race between work and timeout
  return Promise.race([workPromise, timeoutPromise]);
}

/**
 * Get current lock statistics (for monitoring/debugging)
 */
export function getLockStats() {
  const now = Date.now();
  const locks = Array.from(lockMetadata.entries()).map(([tokenId, metadata]) => ({
    tokenHash: tokenId.substring(0, 8) + '...',
    durationMs: now - metadata.startTime,
  }));
  
  return {
    activeLocks: tokenLocks.size,
    locks,
  };
}

/**
 * Force clear all locks (emergency use only - for testing)
 */
export function clearAllLocks() {
  logger.warn('[TokenLock] Force clearing all locks', { count: tokenLocks.size });
  
  // Clear all timeouts
  Array.from(lockMetadata.values()).forEach(metadata => {
    clearTimeout(metadata.timeoutId);
  });
  
  tokenLocks.clear();
  lockMetadata.clear();
}
