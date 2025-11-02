import cron from 'node-cron';
import { promises as fs } from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { storageFacade } from './storage-facade';
import { log as logger } from './utils/logger';

const execAsync = promisify(exec);
const BACKUPS_DIR = path.join(process.cwd(), 'backups');
const ROTATION_SCRIPT = path.join(process.cwd(), 'scripts/backup-rotation.sh');

export async function createBackup(): Promise<{ filename: string; size: number; timestamp: string }> {
  await fs.mkdir(BACKUPS_DIR, { recursive: true });
  
  const timestamp = new Date().toISOString();
  const filename = `backup-${timestamp.replace(/:/g, '-').replace(/\./g, '-')}.json`;
  const filepath = path.join(BACKUPS_DIR, filename);
  
  const [users, clients, serviceOrders, budgets, financialRecords, paymentRequests, schedules, auditLogs] = await Promise.all([
    storageFacade.getAllUsers(),
    storageFacade.getAllClients(),
    storageFacade.getAllServiceOrdersForBackup(),
    storageFacade.getAllBudgetsForBackup(),
    storageFacade.getAllFinancialRecords(),
    storageFacade.getAllPaymentRequests(),
    storageFacade.getAllSchedules(),
    storageFacade.getAllAuditLogs(),
  ]);
  
  const usersWithoutPasswords = users.map(({ password, ...user }) => user);
  
  const backupData = {
    timestamp,
    data: {
      users: usersWithoutPasswords,
      clients,
      serviceOrders,
      budgets,
      financialRecords,
      paymentRequests,
      schedules,
      auditLogs,
    },
  };
  
  const content = JSON.stringify(backupData, null, 2);
  await fs.writeFile(filepath, content, 'utf8');
  
  const stats = await fs.stat(filepath);
  
  logger.info('Backup created', { filename, size: stats.size });
  
  return {
    filename,
    size: stats.size,
    timestamp,
  };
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

export function initializeBackupScheduler() {
  // Daily backup at 23:30 (Brazil timezone)
  cron.schedule('30 23 * * *', async () => {
    try {
      logger.info('Running scheduled backup at 23:30');
      await createBackup();
      logger.info('Scheduled backup completed successfully');
      
      // Run rotation after backup to clean up old files
      await rotateBackups();
    } catch (error) {
      logger.error('Error during scheduled backup', { error });
    }
  }, {
    timezone: 'America/Sao_Paulo'
  });
  
  logger.info('Backup scheduler initialized - daily backups at 23:30');
}
