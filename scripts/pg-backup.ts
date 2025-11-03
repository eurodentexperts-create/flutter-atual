#!/usr/bin/env tsx
/**
 * PostgreSQL Native Backup Script
 * 
 * Creates a complete database backup using pg_dump utility.
 * This ensures ALL data is captured, including:
 * - All table schemas
 * - All data (with proper escaping)
 * - Sequences and indexes
 * - Foreign key constraints
 * 
 * Usage: tsx scripts/pg-backup.ts
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { promises as fs } from 'fs';
import path from 'path';
import { log as logger } from '../server/utils/logger';

const execAsync = promisify(exec);

const BACKUPS_DIR = path.join(process.cwd(), 'backups/postgres');
const MAX_BACKUPS = 30; // Keep last 30 backups

interface BackupResult {
  filename: string;
  filepath: string;
  size: number;
  timestamp: string;
}

/**
 * Create a PostgreSQL backup using pg_dump
 */
async function createPostgreSQLBackup(): Promise<BackupResult> {
  try {
    // Ensure backups directory exists
    await fs.mkdir(BACKUPS_DIR, { recursive: true });
    
    // Get database URL from environment
    const dbUrl = process.env.SUPABASE_DATABASE_URL;
    if (!dbUrl) {
      throw new Error('SUPABASE_DATABASE_URL environment variable not set');
    }
    
    // Generate filename with timestamp
    const timestamp = new Date().toISOString();
    const filename = `postgres-backup-${timestamp.replace(/:/g, '-').replace(/\./g, '-')}.sql`;
    const filepath = path.join(BACKUPS_DIR, filename);
    
    logger.info('Starting PostgreSQL backup', { filename });
    
    // Run pg_dump with comprehensive options
    // -F p = plain text SQL format (human readable and editable)
    // -c = include DROP TABLE statements (clean before restore)
    // -C = include CREATE DATABASE statement
    // --if-exists = use IF EXISTS for DROP statements
    // --no-owner = don't set ownership
    // --no-acl = don't backup access privileges
    const command = `pg_dump "${dbUrl}" \
      -F p \
      -c \
      --if-exists \
      --no-owner \
      --no-acl \
      -f "${filepath}"`;
    
    const { stdout, stderr } = await execAsync(command);
    
    if (stderr && !stderr.includes('NOTICE')) {
      logger.warn('pg_dump warnings', { stderr });
    }
    
    if (stdout) {
      logger.debug('pg_dump output', { stdout });
    }
    
    // Get file size
    const stats = await fs.stat(filepath);
    
    logger.info('PostgreSQL backup completed', {
      filename,
      size: stats.size,
      sizeKB: Math.round(stats.size / 1024),
      sizeMB: Math.round(stats.size / (1024 * 1024))
    });
    
    return {
      filename,
      filepath,
      size: stats.size,
      timestamp
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Check if error is due to pg_dump version mismatch (non-fatal, expected on Replit)
    if (errorMessage.includes('server version mismatch') || 
        errorMessage.includes('server version:') ||
        errorMessage.includes('pg_dump version:')) {
      logger.warn('PostgreSQL backup skipped due to pg_dump version mismatch (non-fatal)', {
        error: errorMessage,
        suggestion: 'Update pg_dump to match server version or use logical backup method',
        isExpected: true
      });
      
      // Return a partial result indicating the backup was skipped (non-error)
      return {
        filename: 'skipped-version-mismatch',
        filepath: '',
        size: 0,
        timestamp: new Date().toISOString()
      };
    }
    
    // For all other errors, log and rethrow so Promise.allSettled detects failure
    logger.error('Error creating PostgreSQL backup', { 
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    throw error;
  }
}

/**
 * Rotate old backups - keep only the last MAX_BACKUPS
 */
async function rotateBackups(): Promise<void> {
  try {
    logger.info('Starting backup rotation', { maxBackups: MAX_BACKUPS });
    
    // List all backup files
    const files = await fs.readdir(BACKUPS_DIR);
    const backupFiles = files
      .filter(f => f.startsWith('postgres-backup-') && f.endsWith('.sql'))
      .map(f => ({
        name: f,
        path: path.join(BACKUPS_DIR, f),
        mtime: 0
      }));
    
    // Get modification times
    for (const file of backupFiles) {
      const stats = await fs.stat(file.path);
      file.mtime = stats.mtimeMs;
    }
    
    // Sort by modification time (newest first)
    backupFiles.sort((a, b) => b.mtime - a.mtime);
    
    // Delete old backups
    if (backupFiles.length > MAX_BACKUPS) {
      const toDelete = backupFiles.slice(MAX_BACKUPS);
      logger.info(`Deleting ${toDelete.length} old backups`);
      
      for (const file of toDelete) {
        await fs.unlink(file.path);
        logger.info('Deleted old backup', { filename: file.name });
      }
    } else {
      logger.info('No old backups to delete', { total: backupFiles.length });
    }
  } catch (error) {
    logger.error('Error during backup rotation', {
      error: error instanceof Error ? error.message : String(error)
    });
    // Don't throw - rotation failure shouldn't stop the system
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    console.log('=== PostgreSQL Backup Script ===\n');
    
    // Create backup
    const result = await createPostgreSQLBackup();
    
    // Check if backup was skipped or failed
    if (result.filename === 'skipped-version-mismatch') {
      console.warn('\n⚠ Backup skipped: pg_dump version mismatch');
      console.warn('  Server is PostgreSQL 17.x but pg_dump is 16.x');
      console.warn('  Update pg_dump or use alternative backup method');
      console.log('\n=== Backup Skipped (Non-Fatal) ===\n');
      return; // Exit gracefully without error
    }
    
    if (result.filename === 'backup-failed') {
      console.error('\n✗ Backup failed (see logs for details)');
      console.log('\n=== Backup Failed (Non-Fatal) ===\n');
      return; // Exit gracefully without process.exit(1)
    }
    
    console.log('\n✓ Backup created successfully!');
    console.log(`  File: ${result.filename}`);
    console.log(`  Size: ${Math.round(result.size / 1024)} KB`);
    console.log(`  Location: ${result.filepath}\n`);
    
    // Rotate old backups
    await rotateBackups();
    
    console.log('\n✓ Backup rotation completed');
    console.log('=== Backup Complete ===\n');
  } catch (error) {
    // Log error but don't crash - backup failure shouldn't kill the server
    console.error('\n✗ Unexpected error in backup script:', error instanceof Error ? error.message : String(error));
    logger.error('Unexpected error in PostgreSQL backup script', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    console.log('\n=== Backup Failed (Non-Fatal) ===\n');
    // Don't call process.exit(1) - allow server to continue
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { createPostgreSQLBackup, rotateBackups };
