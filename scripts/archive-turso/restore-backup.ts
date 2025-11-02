import { promises as fs } from 'fs';
import path from 'path';
import { db } from '../server/db';
import { 
  users, 
  clients, 
  serviceOrders, 
  budgets, 
  financialRecords, 
  paymentRequests, 
  schedules, 
  auditLogs 
} from '../shared/schema';
import { sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { migrate } from 'drizzle-orm/libsql/migrator';

interface BackupData {
  timestamp: string;
  data: {
    users: any[];
    clients: any[];
    serviceOrders: any[];
    budgets: any[];
    financialRecords: any[];
    paymentRequests: any[];
    schedules: any[];
    auditLogs: any[];
  };
}

const DEFAULT_PASSWORD = 'Martelinho@2025';

async function ensureTables() {
  console.log('🔧 Ensuring database tables exist...');
  
  try {
    // Try to push schema using drizzle-kit
    const { execSync } = await import('child_process');
    execSync('bunx drizzle-kit push --force', { stdio: 'inherit' });
    console.log('✅ Database schema synced');
  } catch (error: any) {
    // If drizzle-kit fails, we'll just continue - tables might already exist
    console.log('⚠️  drizzle-kit push failed, assuming tables exist or will be created on first query');
  }
}

async function restoreBackup(backupFilePath: string) {
  console.log('🔄 Starting database restoration...');
  console.log(`📁 Reading backup file: ${backupFilePath}`);

  const backupContent = await fs.readFile(backupFilePath, 'utf8');
  const backup: BackupData = JSON.parse(backupContent);

  console.log(`📅 Backup timestamp: ${backup.timestamp}`);
  console.log(`📊 Data summary:`);
  console.log(`   - Users: ${backup.data.users?.length || 0}`);
  console.log(`   - Clients: ${backup.data.clients?.length || 0}`);
  console.log(`   - Service Orders: ${backup.data.serviceOrders?.length || 0}`);
  console.log(`   - Budgets: ${backup.data.budgets?.length || 0}`);
  console.log(`   - Financial Records: ${backup.data.financialRecords?.length || 0}`);
  console.log(`   - Payment Requests: ${backup.data.paymentRequests?.length || 0}`);
  console.log(`   - Schedules: ${backup.data.schedules?.length || 0}`);
  console.log(`   - Audit Logs: ${backup.data.auditLogs?.length || 0}`);

  console.log('\n🗑️  Clearing existing data...');

  // Get existing users to preserve passwords
  const existingUsers = await db.select().from(users);
  const passwordMap = new Map(existingUsers.map(u => [u.id, u.password]));

  // Delete in reverse order of dependencies
  await db.delete(auditLogs);
  await db.delete(schedules);
  await db.delete(paymentRequests);
  await db.delete(financialRecords);
  await db.delete(budgets);
  await db.delete(serviceOrders);
  await db.delete(clients);
  await db.delete(users);

  console.log('✅ Existing data cleared');

  // Hash the default password once
  const hashedDefaultPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  // Restore users
  if (backup.data.users && backup.data.users.length > 0) {
    console.log(`\n👥 Restoring ${backup.data.users.length} users...`);
    
    for (const user of backup.data.users) {
      // Use existing password if available, otherwise use default
      const password = passwordMap.get(user.id) || hashedDefaultPassword;
      
      // Convert date string to Date object
      const createdAt = user.createdAt ? new Date(user.createdAt) : new Date();
      
      await db.insert(users).values({
        id: user.id,
        username: user.username,
        password,
        name: user.name,
        role: user.role,
        clientAccess: user.clientAccess,
        fiscalName: user.fiscalName,
        nif: user.nif,
        fiscalAddress: user.fiscalAddress,
        postalCode: user.postalCode,
        city: user.city,
        country: user.country,
        invoiceEmail: user.invoiceEmail,
        createdAt,
      });
    }
    console.log('✅ Users restored');
  }

  // Restore clients
  if (backup.data.clients && backup.data.clients.length > 0) {
    console.log(`\n🏢 Restoring ${backup.data.clients.length} clients...`);
    
    for (const client of backup.data.clients) {
      const createdAt = client.createdAt ? new Date(client.createdAt) : new Date();
      
      await db.insert(clients).values({
        id: client.id,
        name: client.name,
        location: client.location,
        createdAt,
      });
    }
    console.log('✅ Clients restored');
  }

  // Restore service orders
  if (backup.data.serviceOrders && backup.data.serviceOrders.length > 0) {
    console.log(`\n📋 Restoring ${backup.data.serviceOrders.length} service orders...`);
    
    for (const order of backup.data.serviceOrders) {
      const date = order.date ? new Date(order.date) : new Date();
      const createdAt = order.createdAt ? new Date(order.createdAt) : new Date();
      
      await db.insert(serviceOrders).values({
        id: order.id,
        clientId: order.clientId,
        technicianId: order.technicianId,
        vehicle: order.vehicle,
        plate: order.plate || null,
        chassis: order.chassis || null,
        serviceType: order.serviceType,
        workedParts: order.workedParts || null,
        awCount: order.awCount || null,
        serviceValue: order.serviceValue || null,
        adminValue: order.adminValue || null,
        status: order.status,
        date,
        images: order.images || null,
        notes: order.notes || null,
        createdAt,
      });
    }
    console.log('✅ Service orders restored');
  }

  // Restore budgets
  if (backup.data.budgets && backup.data.budgets.length > 0) {
    console.log(`\n💰 Restoring ${backup.data.budgets.length} budgets...`);
    
    for (const budget of backup.data.budgets) {
      const date = budget.date ? new Date(budget.date) : new Date();
      const createdAt = budget.createdAt ? new Date(budget.createdAt) : new Date();
      
      await db.insert(budgets).values({
        id: budget.id,
        date,
        clientId: budget.clientId,
        vehicle: budget.vehicle,
        plate: budget.plate || null,
        chassis: budget.chassis || null,
        vehicleDamage: budget.vehicleDamage || null,
        vehicleImage: budget.vehicleImage || null,
        images: budget.images || null,
        totalValue: budget.totalValue || null,
        totalAW: budget.totalAW || null,
        status: budget.status,
        publicToken: budget.publicToken || null,
        createdAt,
      });
    }
    console.log('✅ Budgets restored');
  }

  // Restore financial records
  if (backup.data.financialRecords && backup.data.financialRecords.length > 0) {
    console.log(`\n💵 Restoring ${backup.data.financialRecords.length} financial records...`);
    
    for (const record of backup.data.financialRecords) {
      const date = record.date ? new Date(record.date) : new Date();
      const createdAt = record.createdAt ? new Date(record.createdAt) : new Date();
      
      await db.insert(financialRecords).values({
        id: record.id,
        type: record.type,
        amount: record.amount,
        description: record.description,
        category: record.category || null,
        userId: record.userId,
        date,
        createdAt,
      });
    }
    console.log('✅ Financial records restored');
  }

  // Restore payment requests
  if (backup.data.paymentRequests && backup.data.paymentRequests.length > 0) {
    console.log(`\n💳 Restoring ${backup.data.paymentRequests.length} payment requests...`);
    
    for (const request of backup.data.paymentRequests) {
      const requestDate = request.requestDate ? new Date(request.requestDate) : new Date();
      const reviewDate = request.reviewDate ? new Date(request.reviewDate) : null;
      const paymentDate = request.paymentDate ? new Date(request.paymentDate) : null;
      const createdAt = request.createdAt ? new Date(request.createdAt) : new Date();
      
      await db.insert(paymentRequests).values({
        id: request.id,
        technicianId: request.technicianId,
        serviceOrderIds: request.serviceOrderIds,
        totalAmount: request.totalAmount,
        status: request.status,
        requestDate,
        reviewedBy: request.reviewedBy || null,
        reviewDate,
        notes: request.notes || null,
        paymentDate,
        paymentMethod: request.paymentMethod || null,
        paymentProof: request.paymentProof || null,
        paymentNotes: request.paymentNotes || null,
        createdAt,
      });
    }
    console.log('✅ Payment requests restored');
  }

  // Restore schedules
  if (backup.data.schedules && backup.data.schedules.length > 0) {
    console.log(`\n📅 Restoring ${backup.data.schedules.length} schedules...`);
    
    for (const schedule of backup.data.schedules) {
      const date = schedule.date ? new Date(schedule.date) : new Date();
      const createdAt = schedule.createdAt ? new Date(schedule.createdAt) : new Date();
      const updatedAt = schedule.updatedAt ? new Date(schedule.updatedAt) : new Date();
      
      await db.insert(schedules).values({
        id: schedule.id,
        technicianId: schedule.technicianId,
        clientId: schedule.clientId,
        date,
        period: schedule.period,
        serviceType: schedule.serviceType,
        vehicle: schedule.vehicle,
        plate: schedule.plate || null,
        location: schedule.location || null,
        notes: schedule.notes || null,
        status: schedule.status,
        createdBy: schedule.createdBy,
        createdAt,
        updatedAt,
      });
    }
    console.log('✅ Schedules restored');
  }

  // Restore audit logs
  if (backup.data.auditLogs && backup.data.auditLogs.length > 0) {
    console.log(`\n📝 Restoring ${backup.data.auditLogs.length} audit logs...`);
    
    for (const log of backup.data.auditLogs) {
      const createdAt = log.createdAt ? new Date(log.createdAt) : new Date();
      
      await db.insert(auditLogs).values({
        id: log.id,
        entityType: log.entityType,
        entityId: log.entityId,
        action: log.action,
        userId: log.userId,
        changes: log.changes || null,
        description: log.description,
        createdAt,
      });
    }
    console.log('✅ Audit logs restored');
  }

  // Reset autoincrement sequences to max ID + 1 for each table
  console.log('\n🔧 Resetting autoincrement sequences...');
  
  const tables = [
    { name: 'users', data: backup.data.users },
    { name: 'clients', data: backup.data.clients },
    { name: 'service_orders', data: backup.data.serviceOrders },
    { name: 'budgets', data: backup.data.budgets },
    { name: 'financial_records', data: backup.data.financialRecords },
    { name: 'payment_requests', data: backup.data.paymentRequests },
    { name: 'schedules', data: backup.data.schedules },
    { name: 'audit_logs', data: backup.data.auditLogs },
  ];

  for (const table of tables) {
    if (table.data && table.data.length > 0) {
      const maxId = Math.max(...table.data.map((item: any) => item.id));
      await db.run(sql.raw(`UPDATE sqlite_sequence SET seq = ${maxId} WHERE name = '${table.name}'`));
    }
  }

  console.log('✅ Sequences reset');

  console.log('\n✅ Database restoration completed successfully!');
  console.log(`\n⚠️  Note: Users without existing passwords have been set to: ${DEFAULT_PASSWORD}`);
  console.log('   Please ensure users change their passwords on next login.\n');
}

// Get backup file path from command line or use the provided backup
const backupFile = process.argv[2] || path.join(process.cwd(), 'attached_assets/backup-2025-11-02T09-59-28-231Z_1762084469827.json');

async function main() {
  await ensureTables();
  await restoreBackup(backupFile);
}

main()
  .then(() => {
    console.log('🎉 Restoration process finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during restoration:', error);
    process.exit(1);
  });
