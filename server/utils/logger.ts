/**
 * CORREÇÃO 3: Logger Estruturado com Winston
 * 
 * Logger centralizado com:
 * - Níveis: error, warn, info, debug
 * - Formato JSON estruturado para produção
 * - Sanitização automática de dados sensíveis
 * - Transports diferentes para dev/prod
 * - ZERO console.log em produção
 */

import winston from 'winston';
import { sanitizeForLog } from './log-sanitizer';

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Custom format that sanitizes metadata before logging
 */
const sanitizeFormat = winston.format((info) => {
  // Sanitize metadata if present
  if (info.metadata && typeof info.metadata === 'object') {
    info.metadata = sanitizeForLog(info.metadata);
  }
  
  // Sanitize extra fields
  const { level, message, timestamp, metadata, ...extra } = info;
  if (Object.keys(extra).length > 0) {
    info.extra = sanitizeForLog(extra);
  }
  
  return info;
});

/**
 * Development format: colorized console output with readable formatting
 */
const developmentFormat = winston.format.combine(
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
  sanitizeFormat(),
  winston.format.colorize(),
  winston.format.printf(({ level, message, timestamp, metadata }) => {
    let log = `${timestamp} [${level}] ${message}`;
    
    // Add metadata if present
    if (metadata && Object.keys(metadata).length > 0) {
      log += ` ${JSON.stringify(metadata)}`;
    }
    
    return log;
  })
);

/**
 * Production format: JSON structured logging for log aggregators
 */
const productionFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
  sanitizeFormat(),
  winston.format.json()
);

/**
 * Create Winston logger instance
 */
const logger = winston.createLogger({
  level: isDevelopment ? 'debug' : 'info',
  format: isDevelopment ? developmentFormat : productionFormat,
  transports: [
    // Console transport for all environments
    new winston.transports.Console({
      stderrLevels: ['error'],
    }),
  ],
  // Don't exit on error
  exitOnError: false,
});

/**
 * Convenience wrapper for logging with metadata
 */
export const log = {
  /**
   * Error level: for errors that need immediate attention
   * @param message - Log message
   * @param meta - Additional metadata (will be sanitized)
   */
  error: (message: string, meta?: any) => {
    logger.error(message, meta);
  },

  /**
   * Warn level: for warnings that should be reviewed
   * @param message - Log message
   * @param meta - Additional metadata (will be sanitized)
   */
  warn: (message: string, meta?: any) => {
    logger.warn(message, meta);
  },

  /**
   * Info level: for general informational messages
   * @param message - Log message
   * @param meta - Additional metadata (will be sanitized)
   */
  info: (message: string, meta?: any) => {
    logger.info(message, meta);
  },

  /**
   * Debug level: for detailed debugging information (dev only)
   * @param message - Log message
   * @param meta - Additional metadata (will be sanitized)
   */
  debug: (message: string, meta?: any) => {
    logger.debug(message, meta);
  },
};

/**
 * Export Winston logger instance for advanced usage
 */
export default logger;
