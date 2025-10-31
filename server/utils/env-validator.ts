/**
 * ============================================================
 * ENVIRONMENT VARIABLES VALIDATOR
 * ============================================================
 * 
 * Validates required environment variables at server startup.
 * Implements "fail-fast" principle: exits immediately if critical
 * variables are missing, preventing server from starting in an
 * invalid state.
 * 
 * USAGE:
 *   import { validateRequiredEnvVars } from './utils/env-validator';
 *   validateRequiredEnvVars(); // Call BEFORE server initialization
 * 
 * CATEGORIES:
 *   - Critical: Server cannot start without these
 *   - Optional: Server can start but features may be limited
 */

import { log as logger } from './logger';

/**
 * Environment variable configuration
 */
interface EnvVarConfig {
  key: string;
  description: string;
  required: boolean;
  validator?: (value: string) => boolean;
  errorMessage?: string;
}

/**
 * CRITICAL ENVIRONMENT VARIABLES
 * Server will NOT start if any of these are missing
 */
const CRITICAL_ENV_VARS: EnvVarConfig[] = [
  {
    key: 'SESSION_SECRET',
    description: 'Secret key for session encryption (min 32 chars)',
    required: true,
    validator: (value) => value.length >= 32,
    errorMessage: 'SESSION_SECRET must be at least 32 characters long'
  },
  {
    key: 'JWT_SECRET',
    description: 'Secret key for JWT token signing (min 32 chars)',
    required: true,
    validator: (value) => value.length >= 32,
    errorMessage: 'JWT_SECRET must be at least 32 characters long'
  },
  {
    key: 'TURSO_DATABASE_URL',
    description: 'Turso database connection URL (libsql://...)',
    required: true,
    validator: (value) => value.startsWith('libsql://') || value.startsWith('http://') || value.startsWith('https://'),
    errorMessage: 'TURSO_DATABASE_URL must be a valid Turso connection URL'
  },
  {
    key: 'TURSO_AUTH_TOKEN',
    description: 'Turso database authentication token',
    required: true,
    validator: (value) => value.length > 0,
    errorMessage: 'TURSO_AUTH_TOKEN cannot be empty'
  },
  {
    key: 'CLOUDINARY_CLOUD_NAME',
    description: 'Cloudinary cloud name for image storage',
    required: true,
  },
  {
    key: 'CLOUDINARY_API_KEY',
    description: 'Cloudinary API key',
    required: true,
  },
  {
    key: 'CLOUDINARY_API_SECRET',
    description: 'Cloudinary API secret',
    required: true,
  },
];

/**
 * OPTIONAL ENVIRONMENT VARIABLES
 * Server will start but log warnings if missing
 */
const OPTIONAL_ENV_VARS: EnvVarConfig[] = [
  {
    key: 'SENTRY_DSN',
    description: 'Sentry DSN for error monitoring (production recommended)',
    required: false,
  },
  {
    key: 'VITE_SENTRY_DSN',
    description: 'Sentry DSN for frontend error monitoring',
    required: false,
  },
  {
    key: 'NODE_ENV',
    description: 'Node environment (development|production)',
    required: false,
  },
];

/**
 * Validation result
 */
interface ValidationResult {
  valid: boolean;
  missing: string[];
  invalid: Array<{ key: string; error: string }>;
  warnings: string[];
}

/**
 * Validate a single environment variable
 */
function validateEnvVar(config: EnvVarConfig): { valid: boolean; error?: string } {
  const value = process.env[config.key];

  // Check if variable exists
  if (!value) {
    return { valid: false, error: `${config.key} is not set` };
  }

  // Run custom validator if provided
  if (config.validator && !config.validator(value)) {
    return {
      valid: false,
      error: config.errorMessage || `${config.key} failed validation`
    };
  }

  return { valid: true };
}

/**
 * Validate all environment variables
 */
function validateEnvironmentVariables(): ValidationResult {
  const result: ValidationResult = {
    valid: true,
    missing: [],
    invalid: [],
    warnings: [],
  };

  // Validate critical variables
  for (const config of CRITICAL_ENV_VARS) {
    const validation = validateEnvVar(config);
    if (!validation.valid) {
      result.valid = false;
      if (validation.error?.includes('is not set')) {
        result.missing.push(config.key);
      } else {
        result.invalid.push({ key: config.key, error: validation.error || 'Invalid value' });
      }
    }
  }

  // Check optional variables
  for (const config of OPTIONAL_ENV_VARS) {
    const value = process.env[config.key];
    if (!value) {
      result.warnings.push(`${config.key} is not set: ${config.description}`);
    }
  }

  return result;
}

/**
 * Get formatted help message for environment setup
 */
function getEnvSetupHelp(): string {
  const lines = [
    '',
    '═══════════════════════════════════════════════════════════════',
    '  ENVIRONMENT VARIABLES SETUP REQUIRED',
    '═══════════════════════════════════════════════════════════════',
    '',
    'The server requires certain environment variables to be configured.',
    'Please follow these steps:',
    '',
    '1. Copy the example file:',
    '   cp .env.example .env',
    '',
    '2. Edit .env and fill in the required values:',
    '',
  ];

  // Add critical variables
  lines.push('   CRITICAL (Server will not start without these):');
  lines.push('   ─────────────────────────────────────────────────');
  for (const config of CRITICAL_ENV_VARS) {
    lines.push(`   • ${config.key}`);
    lines.push(`     ${config.description}`);
    lines.push('');
  }

  // Add optional variables
  lines.push('   OPTIONAL (Recommended for production):');
  lines.push('   ─────────────────────────────────────────────────');
  for (const config of OPTIONAL_ENV_VARS) {
    lines.push(`   • ${config.key}`);
    lines.push(`     ${config.description}`);
    lines.push('');
  }

  lines.push('3. Restart the server after configuring .env');
  lines.push('');
  lines.push('For more information, see .env.example');
  lines.push('═══════════════════════════════════════════════════════════════');
  lines.push('');

  return lines.join('\n');
}

/**
 * Main validation function - Call this at server startup
 * 
 * @throws {Error} Exits process (code 1) if validation fails
 */
export function validateRequiredEnvVars(): void {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  logger.info('Validating environment variables...');

  const result = validateEnvironmentVariables();

  // Log warnings for optional variables
  if (result.warnings.length > 0 && !isDevelopment) {
    logger.warn('Optional environment variables not set:');
    result.warnings.forEach(warning => logger.warn(`  - ${warning}`));
  }

  // Handle validation failures
  if (!result.valid) {
    logger.error('❌ ENVIRONMENT VALIDATION FAILED');
    logger.error('');

    if (result.missing.length > 0) {
      logger.error('Missing required environment variables:');
      result.missing.forEach(key => {
        const config = CRITICAL_ENV_VARS.find(c => c.key === key);
        logger.error(`  ✗ ${key}`);
        if (config) {
          logger.error(`    ${config.description}`);
        }
      });
      logger.error('');
    }

    if (result.invalid.length > 0) {
      logger.error('Invalid environment variable values:');
      result.invalid.forEach(({ key, error }) => {
        logger.error(`  ✗ ${key}: ${error}`);
      });
      logger.error('');
    }

    // Print setup help
    console.error(getEnvSetupHelp());

    // Exit process - FAIL FAST
    logger.error('Server cannot start with invalid environment configuration.');
    logger.error('Exiting...');
    process.exit(1);
  }

  logger.info('✓ All required environment variables are valid');
}

/**
 * Export environment variable lists for documentation/testing
 */
export const ENV_VAR_DOCS = {
  critical: CRITICAL_ENV_VARS,
  optional: OPTIONAL_ENV_VARS,
};
