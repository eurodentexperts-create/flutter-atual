import cron from 'node-cron';
import { promises as fs } from 'fs';
import path from 'path';
import { storageFacade } from './storage-facade';

const BACKUPS_DIR = path.join(process.cwd(), 'backups');

export async function createBackup(): Promise<{ filename: string; size: number; timestamp: string }> {
  await fs.mkdir(BACKUPS_DIR, { recursive: true });
  
  const timestamp = new Date().toISOString();
  const filename = `backup-${timestamp.replace(/:/g, '-').replace(/\./g, '-')}.json`;
  const filepath = path.join(BACKUPS_DIR, filename);
  
  const [users, clients, serviceOrders, budgets, financialRecords, paymentRequests, schedules, auditLogs] = await Promise.all([
    storageFacade.getAllUsers(),
    storageFacade.getAllClients(),
    storageFacade.getAllServiceOrders(),
    storageFacade.getAllBudgets(),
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
  
  console.log(`Backup created: ${filename} (${stats.size} bytes)`);
  
  return {
    filename,
    size: stats.size,
    timestamp,
  };
}

export function initializeBackupScheduler() {
  cron.schedule('30 23 * * *', async () => {
    try {
      console.log('Running scheduled backup at 23:30...');
      await createBackup();
      console.log('Scheduled backup completed successfully');
    } catch (error) {
      console.error('Error during scheduled backup:', error);
    }
  }, {
    timezone: 'America/Sao_Paulo'
  });
  
  console.log('Backup scheduler initialized - daily backups at 23:30');
}
