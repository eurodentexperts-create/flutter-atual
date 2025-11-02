import { promises as fs } from 'fs';
import path from 'path';
import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';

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

async function restoreBackup(backupFilePath: string) {
  console.log('🔄 Starting database restoration...');
  console.log(`📁 Reading backup file: ${backupFilePath}`);

  if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error('Database credentials not configured');
  }

  const client = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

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
  let existingUsers: any[] = [];
  try {
    const result = await client.execute('SELECT id, password FROM users');
    existingUsers = result.rows;
  } catch (e) {
    console.log('⚠️  Could not fetch existing users (table might not exist yet)');
  }
  
  const passwordMap = new Map(existingUsers.map((u: any) => [u.id, u.password]));

  // Delete in reverse order of dependencies
  const tablesToClear = [
    'audit_logs',
    'schedules',
    'payment_requests',
    'financial_records',
    'budgets',
    'invoices',
    'service_orders',
    'refresh_tokens',
    'clients',
    'users',
  ];

  for (const table of tablesToClear) {
    try {
      await client.execute(`DELETE FROM ${table}`);
    } catch (e) {
      // Table might not exist, continue
    }
  }

  console.log('✅ Existing data cleared');

  // Hash the default password once
  const hashedDefaultPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  // Restore users
  if (backup.data.users && backup.data.users.length > 0) {
    console.log(`\n👥 Restoring ${backup.data.users.length} users...`);
    
    for (const user of backup.data.users) {
      const password = passwordMap.get(user.id) || hashedDefaultPassword;
      const createdAt = user.createdAt ? new Date(user.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO users (id, username, password, name, role, client_access, fiscal_name, nif, fiscal_address, postal_code, city, country, invoice_email, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          user.id,
          user.username,
          password,
          user.name,
          user.role,
          user.clientAccess,
          user.fiscalName,
          user.nif,
          user.fiscalAddress,
          user.postalCode,
          user.city,
          user.country,
          user.invoiceEmail,
          createdAt,
        ]
      });
    }
    console.log('✅ Users restored');
  }

  // Restore clients
  if (backup.data.clients && backup.data.clients.length > 0) {
    console.log(`\n🏢 Restoring ${backup.data.clients.length} clients...`);
    
    for (const client_data of backup.data.clients) {
      const createdAt = client_data.createdAt ? new Date(client_data.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO clients (id, name, location, created_at) VALUES (?, ?, ?, ?)`,
        args: [client_data.id, client_data.name, client_data.location, createdAt]
      });
    }
    console.log('✅ Clients restored');
  }

  // Restore service orders
  if (backup.data.serviceOrders && backup.data.serviceOrders.length > 0) {
    console.log(`\n📋 Restoring ${backup.data.serviceOrders.length} service orders...`);
    
    for (const order of backup.data.serviceOrders) {
      const date = order.date ? new Date(order.date).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const createdAt = order.createdAt ? new Date(order.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO service_orders (id, client_id, technician_id, vehicle, plate, chassis, service_type, worked_parts, aw_count, service_value, admin_value, status, date, images, notes, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          order.id,
          order.clientId,
          order.technicianId,
          order.vehicle,
          order.plate,
          order.chassis,
          order.serviceType,
          order.workedParts,
          order.awCount,
          order.serviceValue,
          order.adminValue,
          order.status,
          date,
          order.images,
          order.notes,
          createdAt,
        ]
      });
    }
    console.log('✅ Service orders restored');
  }

  // Restore budgets
  if (backup.data.budgets && backup.data.budgets.length > 0) {
    console.log(`\n💰 Restoring ${backup.data.budgets.length} budgets...`);
    
    for (const budget of backup.data.budgets) {
      const date = budget.date ? new Date(budget.date).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const createdAt = budget.createdAt ? new Date(budget.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO budgets (id, date, client_id, vehicle, plate, chassis, vehicle_damage, vehicle_image, images, total_value, total_aw, status, public_token, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          budget.id,
          date,
          budget.clientId,
          budget.vehicle,
          budget.plate,
          budget.chassis,
          budget.vehicleDamage,
          budget.vehicleImage,
          budget.images,
          budget.totalValue,
          budget.totalAW,
          budget.status,
          budget.publicToken,
          createdAt,
        ]
      });
    }
    console.log('✅ Budgets restored');
  }

  // Restore financial records
  if (backup.data.financialRecords && backup.data.financialRecords.length > 0) {
    console.log(`\n💵 Restoring ${backup.data.financialRecords.length} financial records...`);
    
    for (const record of backup.data.financialRecords) {
      const date = record.date ? new Date(record.date).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const createdAt = record.createdAt ? new Date(record.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO financial_records (id, type, amount, description, category, user_id, date, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          record.id,
          record.type,
          record.amount,
          record.description,
          record.category,
          record.userId,
          date,
          createdAt,
        ]
      });
    }
    console.log('✅ Financial records restored');
  }

  // Restore payment requests
  if (backup.data.paymentRequests && backup.data.paymentRequests.length > 0) {
    console.log(`\n💳 Restoring ${backup.data.paymentRequests.length} payment requests...`);
    
    for (const request of backup.data.paymentRequests) {
      const requestDate = request.requestDate ? new Date(request.requestDate).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const reviewDate = request.reviewDate ? new Date(request.reviewDate).getTime() / 1000 : null;
      const paymentDate = request.paymentDate ? new Date(request.paymentDate).getTime() / 1000 : null;
      const createdAt = request.createdAt ? new Date(request.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO payment_requests (id, technician_id, service_order_ids, total_amount, status, request_date, reviewed_by, review_date, notes, payment_date, payment_method, payment_proof, payment_notes, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          request.id,
          request.technicianId,
          request.serviceOrderIds,
          request.totalAmount,
          request.status,
          requestDate,
          request.reviewedBy,
          reviewDate,
          request.notes,
          paymentDate,
          request.paymentMethod,
          request.paymentProof,
          request.paymentNotes,
          createdAt,
        ]
      });
    }
    console.log('✅ Payment requests restored');
  }

  // Restore schedules
  if (backup.data.schedules && backup.data.schedules.length > 0) {
    console.log(`\n📅 Restoring ${backup.data.schedules.length} schedules...`);
    
    for (const schedule of backup.data.schedules) {
      const date = schedule.date ? new Date(schedule.date).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const createdAt = schedule.createdAt ? new Date(schedule.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      const updatedAt = schedule.updatedAt ? new Date(schedule.updatedAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO schedules (id, technician_id, client_id, date, period, service_type, vehicle, plate, location, notes, status, created_by, created_at, updated_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          schedule.id,
          schedule.technicianId,
          schedule.clientId,
          date,
          schedule.period,
          schedule.serviceType,
          schedule.vehicle,
          schedule.plate,
          schedule.location,
          schedule.notes,
          schedule.status,
          schedule.createdBy,
          createdAt,
          updatedAt,
        ]
      });
    }
    console.log('✅ Schedules restored');
  }

  // Restore audit logs
  if (backup.data.auditLogs && backup.data.auditLogs.length > 0) {
    console.log(`\n📝 Restoring ${backup.data.auditLogs.length} audit logs...`);
    
    for (const log of backup.data.auditLogs) {
      const createdAt = log.createdAt ? new Date(log.createdAt).getTime() / 1000 : Math.floor(Date.now() / 1000);
      
      await client.execute({
        sql: `INSERT INTO audit_logs (id, entity_type, entity_id, action, user_id, changes, description, created_at) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          log.id,
          log.entityType,
          log.entityId,
          log.action,
          log.userId,
          log.changes,
          log.description,
          createdAt,
        ]
      });
    }
    console.log('✅ Audit logs restored');
  }

  // Reset autoincrement sequences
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
      try {
        await client.execute(`UPDATE sqlite_sequence SET seq = ${maxId} WHERE name = '${table.name}'`);
      } catch (e) {
        // Might fail if no records were inserted yet
      }
    }
  }

  console.log('✅ Sequences reset');

  console.log('\n✅ Database restoration completed successfully!');
  console.log(`\n⚠️  Note: Users without existing passwords have been set to: ${DEFAULT_PASSWORD}`);
  console.log('   Please ensure users change their passwords on next login.\n');
}

const backupFile = process.argv[2] || path.join(process.cwd(), 'attached_assets/backup-2025-11-02T09-59-28-231Z_1762084469827.json');

restoreBackup(backupFile)
  .then(() => {
    console.log('🎉 Restoration process finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during restoration:', error);
    console.error(error.stack);
    process.exit(1);
  });
