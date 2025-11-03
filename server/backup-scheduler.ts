import cron from 'node-cron';
import { promises as fs, createWriteStream } from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { storageFacade } from './storage-facade';
import { log as logger } from './utils/logger';
import { serviceOrderService } from './services';
import { budgetService } from './services';
import { createPostgreSQLBackup } from '../scripts/pg-backup';
import { uploadBackupToGoogleDrive, cleanOldBackupsFromDrive } from './utils/google-drive';
import { db } from './db';
import { sql } from 'drizzle-orm';

const execAsync = promisify(exec);
const BACKUPS_DIR = path.join(process.cwd(), 'backups');
const ROTATION_SCRIPT = path.join(process.cwd(), 'scripts/backup-rotation.sh');
const BATCH_SIZE = 10;

export async function createBackup(): Promise<{ filename: string; size: number; timestamp: string }> {
  await fs.mkdir(BACKUPS_DIR, { recursive: true });
  
  const timestamp = new Date().toISOString();
  const filename = `backup-${timestamp.replace(/:/g, '-').replace(/\./g, '-')}.json`;
  const filepath = path.join(BACKUPS_DIR, filename);
  
  logger.info('Starting streaming backup', { filename });
  
  const stream = createWriteStream(filepath, { encoding: 'utf8' });
  
  try {
    stream.write('{\n');
    stream.write(`  "timestamp": "${timestamp}",\n`);
    stream.write('  "data": {\n');
    
    const [users, clients, financialRecords, paymentRequests, schedules, auditLogs, invoices, companySettings, refreshTokensList] = await Promise.all([
      storageFacade.getAllUsers(),
      storageFacade.getAllClients(),
      storageFacade.getAllFinancialRecords(),
      storageFacade.getAllPaymentRequests(),
      storageFacade.getAllSchedules(),
      storageFacade.getAllAuditLogs(),
      storageFacade.getAllInvoices(),
      storageFacade.getCompanySettings(),
      storageFacade.getAllRefreshTokens(),
    ]);
    
    // NOTE: Users include HASHED passwords (bcrypt), not plain text - safe to backup
    stream.write(`    "users": ${JSON.stringify(users, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "clients": ${JSON.stringify(clients, null, 2).replace(/\n/g, '\n    ')},\n`);
    
    logger.info('Streaming service orders in batches...');
    stream.write('    "serviceOrders": [\n');
    let page = 1;
    let hasMore = true;
    let totalSO = 0;
    let isFirstSO = true;
    
    while (hasMore) {
      const result = await serviceOrderService.getAllPaginatedForBackup({ page, limit: BATCH_SIZE });
      
      for (const order of result.data) {
        if (!isFirstSO) stream.write(',\n');
        const orderJson = JSON.stringify(order, null, 2).replace(/\n/g, '\n      ');
        stream.write(`      ${orderJson}`);
        isFirstSO = false;
        totalSO++;
      }
      
      hasMore = result.pagination.hasNext;
      page++;
      logger.info(`Streamed SO batch ${page-1}`, { count: result.data.length, total: totalSO });
    }
    
    stream.write('\n    ],\n');
    
    logger.info('Streaming budgets in batches...');
    stream.write('    "budgets": [\n');
    page = 1;
    hasMore = true;
    let totalBudgets = 0;
    let isFirstBudget = true;
    
    while (hasMore) {
      const result = await budgetService.getAllPaginatedForBackup({ page, limit: BATCH_SIZE });
      
      for (const budget of result.data) {
        if (!isFirstBudget) stream.write(',\n');
        const budgetJson = JSON.stringify(budget, null, 2).replace(/\n/g, '\n      ');
        stream.write(`      ${budgetJson}`);
        isFirstBudget = false;
        totalBudgets++;
      }
      
      hasMore = result.pagination.hasNext;
      page++;
      logger.info(`Streamed budgets batch ${page-1}`, { count: result.data.length, total: totalBudgets });
    }
    
    stream.write('\n    ],\n');
    
    stream.write(`    "financialRecords": ${JSON.stringify(financialRecords, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "paymentRequests": ${JSON.stringify(paymentRequests, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "schedules": ${JSON.stringify(schedules, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "auditLogs": ${JSON.stringify(auditLogs, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "invoices": ${JSON.stringify(invoices, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "companySettings": ${JSON.stringify(companySettings ?? null, null, 2).replace(/\n/g, '\n    ')},\n`);
    stream.write(`    "refreshTokens": ${JSON.stringify(refreshTokensList, null, 2).replace(/\n/g, '\n    ')}\n`);
    
    stream.write('  }\n');
    stream.write('}\n');
    
    await new Promise((resolve, reject) => {
      stream.end((err: Error | undefined) => {
        if (err) reject(err);
        else resolve(undefined);
      });
    });
    
    const stats = await fs.stat(filepath);
    
    logger.info('Streaming backup completed', { 
      filename, 
      size: stats.size,
      serviceOrders: totalSO,
      budgets: totalBudgets
    });
    
    return {
      filename,
      size: stats.size,
      timestamp,
    };
  } catch (error) {
    stream.destroy();
    try {
      await fs.unlink(filepath);
    } catch {}
    throw error;
  }
}

/**
 * Check if any data has changed since the last backup
 * Returns true if there are new/modified records, false otherwise
 */
async function hasDataChangedSinceLastBackup(): Promise<boolean> {
  try {
    // Get the most recent backup file date
    const files = await fs.readdir(BACKUPS_DIR);
    const backupFiles = files.filter(f => f.startsWith('backup-') && f.endsWith('.json'));
    
    if (backupFiles.length === 0) {
      logger.info('No previous backup found - will create first backup');
      return true; // No backup exists, should create one
    }
    
    // Extract timestamps from filenames (format: backup-YYYY-MM-DDTHH-MM-SS-SSSZ.json)
    const timestamps = backupFiles.map(filename => {
      // Convert filename back to ISO format
      const match = filename.match(/backup-(.+)\.json$/);
      if (!match) return null;
      const isoString = match[1].replace(/-/g, (match, offset) => {
        // Replace first 2 hyphens with '-', then 'T', then ':' for time parts
        if (offset < 11) return '-'; // Date part: YYYY-MM-DD
        if (offset === 10) return 'T'; // Separator
        if (offset < 17) return ':'; // Time part: HH:MM:SS
        return '.'; // Milliseconds separator
      });
      return new Date(isoString);
    }).filter(d => d && !isNaN(d.getTime())) as Date[];
    
    if (timestamps.length === 0) {
      logger.warn('Could not parse backup timestamps - will create backup');
      return true;
    }
    
    const lastBackupDate = new Date(Math.max(...timestamps.map(d => d.getTime())));
    logger.info('Last backup date', { lastBackupDate: lastBackupDate.toISOString() });
    
    // Query database for the most recent modification across all tables
    // We check createdAt and updatedAt fields from all major tables
    const query = sql`
      SELECT GREATEST(
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM users),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM clients),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM service_orders),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM budgets),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM financial_records),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM payment_requests),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM schedules),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM audit_logs),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM invoices),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM refresh_tokens)
      ) as latest_modification
    `;
    
    const result = await db.execute(query);
    // Drizzle with postgres.js returns result with rows property
    const latestModification = (result as any).rows?.[0]?.latest_modification as Date;
    
    if (!latestModification) {
      logger.warn('Could not determine latest modification - will create backup');
      return true;
    }
    
    logger.info('Latest data modification', { latestModification });
    
    // If any data was modified after the last backup, we need a new backup
    const hasChanges = new Date(latestModification) > lastBackupDate;
    
    logger.info('Data change check result', { 
      hasChanges,
      lastBackupDate: lastBackupDate.toISOString(),
      latestModification: new Date(latestModification).toISOString()
    });
    
    return hasChanges;
  } catch (error) {
    logger.error('Error checking for data changes - will create backup to be safe', { error });
    return true; // On error, create backup to be safe
  }
}

/**
 * Run backup rotation script to clean up old backups
 * This keeps only the last 30 daily backups and 1 backup per month for 12 months
 */
async function rotateBackups(): Promise<void> {
  try {
    logger.info('Running backup rotation');
    
    // Check if rotation script exists
    try {
      await fs.access(ROTATION_SCRIPT);
    } catch {
      logger.warn('Backup rotation script not found', { path: ROTATION_SCRIPT });
      return;
    }
    
    // Execute rotation script
    const { stdout, stderr } = await execAsync(`bash "${ROTATION_SCRIPT}"`);
    
    if (stdout) {
      logger.info('Backup rotation output', { stdout });
    }
    
    if (stderr) {
      logger.warn('Backup rotation warnings', { stderr });
    }
    
    logger.info('Backup rotation completed');
  } catch (error) {
    logger.error('Error during backup rotation', { error });
    // Don't throw - rotation failure shouldn't stop the system
  }
}

// Export the check function for testing/API use
export async function checkIfBackupNeeded(): Promise<{ needed: boolean; reason: string; lastBackup?: string; latestChange?: string }> {
  const hasChanges = await hasDataChangedSinceLastBackup();
  
  // Get more detailed info for response
  try {
    const files = await fs.readdir(BACKUPS_DIR);
    const backupFiles = files.filter(f => f.startsWith('backup-') && f.endsWith('.json'));
    
    if (backupFiles.length === 0) {
      return {
        needed: true,
        reason: 'No previous backup found'
      };
    }
    
    const timestamps = backupFiles.map(filename => {
      const match = filename.match(/backup-(.+)\.json$/);
      if (!match) return null;
      const isoString = match[1].replace(/-/g, (match, offset) => {
        if (offset < 11) return '-';
        if (offset === 10) return 'T';
        if (offset < 17) return ':';
        return '.';
      });
      return new Date(isoString);
    }).filter(d => d && !isNaN(d.getTime())) as Date[];
    
    const lastBackupDate = new Date(Math.max(...timestamps.map(d => d.getTime())));
    
    // Get latest modification from DB
    const query = sql`
      SELECT GREATEST(
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM users),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM clients),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM service_orders),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM budgets),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM financial_records),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM payment_requests),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM schedules),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM audit_logs),
        (SELECT COALESCE(MAX(GREATEST(created_at, updated_at)), '1970-01-01'::timestamp) FROM invoices),
        (SELECT COALESCE(MAX(created_at), '1970-01-01'::timestamp) FROM refresh_tokens)
      ) as latest_modification
    `;
    
    const result = await db.execute(query);
    // Drizzle with postgres.js returns result with rows property
    const latestModification = (result as any).rows?.[0]?.latest_modification as Date;
    
    return {
      needed: hasChanges,
      reason: hasChanges ? 'Data has changed since last backup' : 'No changes detected since last backup',
      lastBackup: lastBackupDate.toISOString(),
      latestChange: latestModification ? new Date(latestModification).toISOString() : undefined
    };
  } catch (error) {
    return {
      needed: true,
      reason: 'Error checking backup status - will create backup to be safe'
    };
  }
}

export function initializeBackupScheduler() {
  // Daily backup at 23:30 (Brazil timezone)
  cron.schedule('30 23 * * *', async () => {
    try {
      logger.info('Running scheduled backup check at 23:30');
      
      // Check if any data has changed since last backup
      const hasChanges = await hasDataChangedSinceLastBackup();
      
      if (!hasChanges) {
        logger.info('No data changes detected since last backup - skipping backup to save storage');
        return; // Skip backup if no changes
      }
      
      logger.info('Data changes detected - proceeding with backup');
      
      // Run both JSON and PostgreSQL backups in parallel for speed
      const [jsonResult, pgResult] = await Promise.allSettled([
        createBackup().then(result => {
          logger.info('JSON backup completed successfully', result);
          return result;
        }),
        createPostgreSQLBackup().then(result => {
          logger.info('PostgreSQL backup completed successfully', result);
          return result;
        })
      ]);
      
      // Check results
      if (jsonResult.status === 'rejected') {
        logger.error('JSON backup failed', { error: jsonResult.reason });
      }
      
      if (pgResult.status === 'rejected') {
        logger.error('PostgreSQL backup failed', { error: pgResult.reason });
      } else if (pgResult.status === 'fulfilled' && pgResult.value.filename === 'skipped-version-mismatch') {
        logger.warn('PostgreSQL backup skipped due to version mismatch (non-fatal)');
      }
      
      if (jsonResult.status === 'fulfilled' && pgResult.status === 'fulfilled') {
        logger.info('All scheduled backups completed successfully');
      } else if (jsonResult.status === 'fulfilled' || pgResult.status === 'fulfilled') {
        logger.warn('Some backups failed, but at least one succeeded');
      } else {
        logger.error('All backups failed!');
      }
      
      // Upload successful backups to Google Drive
      logger.info('Starting Google Drive upload for backups');
      const driveUploads: Promise<any>[] = [];
      
      if (jsonResult.status === 'fulfilled') {
        const jsonFilePath = path.join(BACKUPS_DIR, jsonResult.value.filename);
        driveUploads.push(
          uploadBackupToGoogleDrive(jsonFilePath, jsonResult.value.filename)
            .then(result => {
              logger.info('JSON backup uploaded to Google Drive', result);
              return { type: 'json', ...result };
            })
            .catch(error => {
              logger.error('Failed to upload JSON backup to Google Drive', { error });
              return { type: 'json', error };
            })
        );
      }
      
      if (pgResult.status === 'fulfilled' && pgResult.value.filename !== 'skipped-version-mismatch') {
        driveUploads.push(
          uploadBackupToGoogleDrive(pgResult.value.filepath, pgResult.value.filename)
            .then(result => {
              logger.info('PostgreSQL backup uploaded to Google Drive', result);
              return { type: 'postgresql', ...result };
            })
            .catch(error => {
              logger.error('Failed to upload PostgreSQL backup to Google Drive', { error });
              return { type: 'postgresql', error };
            })
        );
      }
      
      // Wait for all uploads to complete
      if (driveUploads.length > 0) {
        await Promise.all(driveUploads);
        logger.info('Google Drive uploads completed');
        
        // Clean old backups from Google Drive
        await cleanOldBackupsFromDrive(30).catch(error => {
          logger.error('Failed to clean old backups from Google Drive', { error });
        });
      } else {
        logger.warn('No backups to upload to Google Drive');
      }
      
      // Run rotation after backup to clean up old local files
      await rotateBackups();
    } catch (error) {
      logger.error('Error during scheduled backup', { error });
    }
  }, {
    timezone: 'America/Sao_Paulo'
  });
  
  logger.info('Backup scheduler initialized - daily dual backups (JSON + PostgreSQL) at 23:30 with Google Drive sync');
}
