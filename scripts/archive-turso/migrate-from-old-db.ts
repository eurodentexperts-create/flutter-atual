import { createClient } from '@libsql/client';
import type { Client } from '@libsql/client';

interface MigrationReport {
  users: { success: number; failed: number; errors: string[] };
  clients: { success: number; failed: number; errors: string[] };
  serviceOrders: { success: number; failed: number; errors: string[] };
  budgets: { success: number; failed: number; errors: string[] };
  financialRecords: { success: number; failed: number; errors: string[] };
  schedules: { success: number; failed: number; errors: string[] };
  paymentRequests: { success: number; failed: number; errors: string[] };
  auditLogs: { success: number; failed: number; errors: string[] };
}

interface IdMapping {
  users: Map<number, number>;
  clients: Map<number, number>;
  serviceOrders: Map<number, number>;
  budgets: Map<number, number>;
}

const report: MigrationReport = {
  users: { success: 0, failed: 0, errors: [] },
  clients: { success: 0, failed: 0, errors: [] },
  serviceOrders: { success: 0, failed: 0, errors: [] },
  budgets: { success: 0, failed: 0, errors: [] },
  financialRecords: { success: 0, failed: 0, errors: [] },
  schedules: { success: 0, failed: 0, errors: [] },
  paymentRequests: { success: 0, failed: 0, errors: [] },
  auditLogs: { success: 0, failed: 0, errors: [] },
};

const idMapping: IdMapping = {
  users: new Map(),
  clients: new Map(),
  serviceOrders: new Map(),
  budgets: new Map(),
};

async function connectToOldDatabase(): Promise<Client> {
  console.log('📖 Conectando ao banco de dados ANTIGO (modo somente leitura)...');
  
  const oldDb = createClient({
    url: process.env.OLD_TURSO_DATABASE_URL!,
    authToken: process.env.OLD_TURSO_AUTH_TOKEN!,
  });
  
  // Testar conexão
  try {
    await oldDb.execute('SELECT 1');
    console.log('✅ Conexão com banco ANTIGO estabelecida\n');
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco ANTIGO:', error);
    throw error;
  }
  
  return oldDb;
}

async function connectToNewDatabase(): Promise<Client> {
  console.log('💾 Conectando ao banco de dados ATUAL (modo escrita)...');
  
  const newDb = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  });
  
  // Testar conexão
  try {
    await newDb.execute('SELECT 1');
    console.log('✅ Conexão com banco ATUAL estabelecida\n');
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco ATUAL:', error);
    throw error;
  }
  
  return newDb;
}

async function migrateUsers(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('👤 Migrando usuários...');
  
  try {
    // Buscar usuários existentes no banco atual
    const existingResult = await newDb.execute('SELECT id, username FROM users');
    const existingUsers = new Map<string, number>();
    
    for (const user of existingResult.rows) {
      existingUsers.set(user.username as string, user.id as number);
    }
    
    console.log(`   Encontrados ${existingUsers.size} usuários já existentes no banco atual`);
    
    // LER do banco antigo (somente SELECT)
    const result = await oldDb.execute('SELECT * FROM users');
    const oldUsers = result.rows;
    
    console.log(`   Encontrados ${oldUsers.length} usuários no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.users.success = oldUsers.length;
      return;
    }
    
    let skipped = 0;
    
    for (const oldUser of oldUsers) {
      try {
        const username = oldUser.username as string;
        
        // Verificar se o usuário já existe
        if (existingUsers.has(username)) {
          const existingId = existingUsers.get(username)!;
          idMapping.users.set(oldUser.id as number, existingId);
          report.users.success++;
          skipped++;
          console.log(`   🔗 Usuário "${username}" já existe - mapeando ID ${oldUser.id} → ${existingId}`);
          continue;
        }
        
        const userData = {
          username: username,
          password: oldUser.password as string, // Mantém a senha já criptografada
          name: oldUser.name as string,
          role: oldUser.role as string,
          clientAccess: oldUser.client_access as string | null,
        };
        
        // INSERIR no banco novo
        const insertResult = await newDb.execute({
          sql: 'INSERT INTO users (username, password, name, role, client_access) VALUES (?, ?, ?, ?, ?) RETURNING id',
          args: [userData.username, userData.password, userData.name, userData.role, userData.clientAccess],
        });
        
        const newId = insertResult.rows[0].id as number;
        idMapping.users.set(oldUser.id as number, newId);
        
        report.users.success++;
      } catch (error: any) {
        report.users.failed++;
        report.users.errors.push(`Usuário ${oldUser.username}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.users.success} usuários processados (${skipped} já existentes)`);
    if (report.users.failed > 0) {
      console.log(`   ⚠️  ${report.users.failed} usuários falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar usuários:', error.message);
    throw error;
  }
}

async function migrateClients(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n🏢 Migrando clientes...');
  
  try {
    // Buscar clientes existentes no banco atual
    const existingResult = await newDb.execute('SELECT id, name, location FROM clients');
    const existingClients = new Map<string, number>();
    
    for (const client of existingResult.rows) {
      const key = `${client.name}|${client.location}`;
      existingClients.set(key, client.id as number);
    }
    
    console.log(`   Encontrados ${existingClients.size} clientes já existentes no banco atual`);
    
    const result = await oldDb.execute('SELECT * FROM clients');
    const oldClients = result.rows;
    
    console.log(`   Encontrados ${oldClients.length} clientes no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.clients.success = oldClients.length;
      return;
    }
    
    let skipped = 0;
    
    for (const oldClient of oldClients) {
      try {
        const clientData = {
          name: oldClient.name as string,
          location: oldClient.location as string,
        };
        
        const key = `${clientData.name}|${clientData.location}`;
        
        // Verificar se o cliente já existe
        if (existingClients.has(key)) {
          const existingId = existingClients.get(key)!;
          idMapping.clients.set(oldClient.id as number, existingId);
          report.clients.success++;
          skipped++;
          continue;
        }
        
        const insertResult = await newDb.execute({
          sql: 'INSERT INTO clients (name, location) VALUES (?, ?) RETURNING id',
          args: [clientData.name, clientData.location],
        });
        
        const newId = insertResult.rows[0].id as number;
        idMapping.clients.set(oldClient.id as number, newId);
        
        report.clients.success++;
      } catch (error: any) {
        report.clients.failed++;
        report.clients.errors.push(`Cliente ${oldClient.name}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.clients.success} clientes processados (${skipped} já existentes)`);
    if (report.clients.failed > 0) {
      console.log(`   ⚠️  ${report.clients.failed} clientes falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar clientes:', error.message);
    throw error;
  }
}

async function migrateServiceOrders(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n🔧 Migrando ordens de serviço...');
  
  try {
    const result = await oldDb.execute('SELECT * FROM service_orders');
    const oldOrders = result.rows;
    
    console.log(`   Encontrados ${oldOrders.length} ordens de serviço no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.serviceOrders.success = oldOrders.length;
      return;
    }
    
    for (const oldOrder of oldOrders) {
      try {
        const newClientId = idMapping.clients.get(oldOrder.client_id as number);
        const newTechnicianId = idMapping.users.get(oldOrder.technician_id as number);
        
        if (!newClientId || !newTechnicianId) {
          throw new Error('Cliente ou técnico não encontrado no mapeamento de IDs');
        }
        
        const insertResult = await newDb.execute({
          sql: `INSERT INTO service_orders 
                (client_id, technician_id, vehicle, plate, chassis, service_type, 
                 service_value, admin_value, status, date, images) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
          args: [
            newClientId,
            newTechnicianId,
            oldOrder.vehicle,
            oldOrder.plate,
            oldOrder.chassis,
            oldOrder.service_type,
            oldOrder.service_value,
            oldOrder.admin_value,
            oldOrder.status,
            oldOrder.date,
            oldOrder.images,
          ],
        });
        
        const newId = insertResult.rows[0].id as number;
        idMapping.serviceOrders.set(oldOrder.id as number, newId);
        
        report.serviceOrders.success++;
      } catch (error: any) {
        report.serviceOrders.failed++;
        report.serviceOrders.errors.push(`Ordem #${oldOrder.id}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.serviceOrders.success} ordens migradas com sucesso`);
    if (report.serviceOrders.failed > 0) {
      console.log(`   ⚠️  ${report.serviceOrders.failed} ordens falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar ordens de serviço:', error.message);
    throw error;
  }
}

async function migrateBudgets(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n💰 Migrando orçamentos...');
  
  try {
    const result = await oldDb.execute('SELECT * FROM budgets');
    const oldBudgets = result.rows;
    
    console.log(`   Encontrados ${oldBudgets.length} orçamentos no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.budgets.success = oldBudgets.length;
      return;
    }
    
    for (const oldBudget of oldBudgets) {
      try {
        const newClientId = idMapping.clients.get(oldBudget.client_id as number);
        
        if (!newClientId) {
          throw new Error('Cliente não encontrado no mapeamento de IDs');
        }
        
        const insertResult = await newDb.execute({
          sql: `INSERT INTO budgets 
                (date, client_id, vehicle, plate, chassis, vehicle_damage, 
                 vehicle_image, images, total_value, total_aw, status) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
          args: [
            oldBudget.date,
            newClientId,
            oldBudget.vehicle,
            oldBudget.plate,
            oldBudget.chassis,
            oldBudget.vehicle_damage,
            oldBudget.vehicle_image,
            oldBudget.images,
            oldBudget.total_value,
            oldBudget.total_aw,
            oldBudget.status,
          ],
        });
        
        const newId = insertResult.rows[0].id as number;
        idMapping.budgets.set(oldBudget.id as number, newId);
        
        report.budgets.success++;
      } catch (error: any) {
        report.budgets.failed++;
        report.budgets.errors.push(`Orçamento #${oldBudget.id}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.budgets.success} orçamentos migrados com sucesso`);
    if (report.budgets.failed > 0) {
      console.log(`   ⚠️  ${report.budgets.failed} orçamentos falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar orçamentos:', error.message);
    throw error;
  }
}

async function migrateFinancialRecords(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n💵 Migrando registros financeiros...');
  
  try {
    const result = await oldDb.execute('SELECT * FROM financial_records');
    const oldRecords = result.rows;
    
    console.log(`   Encontrados ${oldRecords.length} registros financeiros no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.financialRecords.success = oldRecords.length;
      return;
    }
    
    for (const oldRecord of oldRecords) {
      try {
        const newUserId = idMapping.users.get(oldRecord.user_id as number);
        
        if (!newUserId) {
          throw new Error('Usuário não encontrado no mapeamento de IDs');
        }
        
        await newDb.execute({
          sql: `INSERT INTO financial_records 
                (type, amount, description, category, user_id, date) 
                VALUES (?, ?, ?, ?, ?, ?)`,
          args: [
            oldRecord.type,
            oldRecord.amount,
            oldRecord.description,
            oldRecord.category,
            newUserId,
            oldRecord.date,
          ],
        });
        
        report.financialRecords.success++;
      } catch (error: any) {
        report.financialRecords.failed++;
        report.financialRecords.errors.push(`Registro #${oldRecord.id}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.financialRecords.success} registros migrados com sucesso`);
    if (report.financialRecords.failed > 0) {
      console.log(`   ⚠️  ${report.financialRecords.failed} registros falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar registros financeiros:', error.message);
    throw error;
  }
}

async function migrateSchedules(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n📅 Migrando agendamentos...');
  
  try {
    const result = await oldDb.execute('SELECT * FROM schedules');
    const oldSchedules = result.rows;
    
    console.log(`   Encontrados ${oldSchedules.length} agendamentos no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.schedules.success = oldSchedules.length;
      return;
    }
    
    for (const oldSchedule of oldSchedules) {
      try {
        const newTechnicianId = idMapping.users.get(oldSchedule.technician_id as number);
        const newClientId = idMapping.clients.get(oldSchedule.client_id as number);
        const newCreatedById = idMapping.users.get(oldSchedule.created_by as number);
        
        if (!newTechnicianId || !newClientId || !newCreatedById) {
          throw new Error('Técnico, cliente ou criador não encontrado no mapeamento de IDs');
        }
        
        await newDb.execute({
          sql: `INSERT INTO schedules 
                (technician_id, client_id, date, period, service_type, vehicle, 
                 plate, location, notes, status, created_by) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            newTechnicianId,
            newClientId,
            oldSchedule.date,
            oldSchedule.period,
            oldSchedule.service_type,
            oldSchedule.vehicle,
            oldSchedule.plate,
            oldSchedule.location,
            oldSchedule.notes,
            oldSchedule.status,
            newCreatedById,
          ],
        });
        
        report.schedules.success++;
      } catch (error: any) {
        report.schedules.failed++;
        report.schedules.errors.push(`Agendamento #${oldSchedule.id}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.schedules.success} agendamentos migrados com sucesso`);
    if (report.schedules.failed > 0) {
      console.log(`   ⚠️  ${report.schedules.failed} agendamentos falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar agendamentos:', error.message);
    throw error;
  }
}

async function migratePaymentRequests(oldDb: Client, newDb: Client, dryRun: boolean = false) {
  console.log('\n💳 Migrando solicitações de pagamento...');
  
  try {
    const result = await oldDb.execute('SELECT * FROM payment_requests');
    const oldRequests = result.rows;
    
    console.log(`   Encontrados ${oldRequests.length} solicitações no banco antigo`);
    
    if (dryRun) {
      console.log('   🔍 [DRY RUN] Simulando importação...');
      report.paymentRequests.success = oldRequests.length;
      return;
    }
    
    for (const oldRequest of oldRequests) {
      try {
        const newTechnicianId = idMapping.users.get(oldRequest.technician_id as number);
        const newReviewedBy = oldRequest.reviewed_by ? (idMapping.users.get(oldRequest.reviewed_by as number) || null) : null;
        
        if (!newTechnicianId) {
          throw new Error('Técnico não encontrado no mapeamento de IDs');
        }
        
        // Mapear IDs das ordens de serviço
        const oldOrderIds = JSON.parse(oldRequest.service_order_ids as string) as number[];
        const newOrderIds = oldOrderIds
          .map(oldId => idMapping.serviceOrders.get(oldId))
          .filter(id => id !== undefined);
        
        await newDb.execute({
          sql: `INSERT INTO payment_requests 
                (technician_id, service_order_ids, total_amount, status, 
                 request_date, reviewed_by, review_date, notes) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            newTechnicianId,
            JSON.stringify(newOrderIds),
            oldRequest.total_amount,
            oldRequest.status,
            oldRequest.request_date,
            newReviewedBy,
            oldRequest.review_date || null,
            oldRequest.notes || null,
          ],
        });
        
        report.paymentRequests.success++;
      } catch (error: any) {
        report.paymentRequests.failed++;
        report.paymentRequests.errors.push(`Solicitação #${oldRequest.id}: ${error.message}`);
      }
    }
    
    console.log(`   ✅ ${report.paymentRequests.success} solicitações migradas com sucesso`);
    if (report.paymentRequests.failed > 0) {
      console.log(`   ⚠️  ${report.paymentRequests.failed} solicitações falharam`);
    }
  } catch (error: any) {
    console.error('   ❌ Erro ao migrar solicitações de pagamento:', error.message);
    throw error;
  }
}

async function printReport() {
  console.log('\n\n');
  console.log('═══════════════════════════════════════════════════════');
  console.log('📊 RELATÓRIO DE MIGRAÇÃO');
  console.log('═══════════════════════════════════════════════════════');
  
  const entities = [
    { name: 'Usuários', data: report.users },
    { name: 'Clientes', data: report.clients },
    { name: 'Ordens de Serviço', data: report.serviceOrders },
    { name: 'Orçamentos', data: report.budgets },
    { name: 'Registros Financeiros', data: report.financialRecords },
    { name: 'Agendamentos', data: report.schedules },
    { name: 'Solicitações de Pagamento', data: report.paymentRequests },
  ];
  
  for (const entity of entities) {
    const total = entity.data.success + entity.data.failed;
    console.log(`\n${entity.name}:`);
    console.log(`  ✅ Sucesso: ${entity.data.success}/${total}`);
    if (entity.data.failed > 0) {
      console.log(`  ❌ Falhas: ${entity.data.failed}/${total}`);
      console.log(`  Erros:`);
      entity.data.errors.slice(0, 5).forEach(error => {
        console.log(`    - ${error}`);
      });
      if (entity.data.errors.length > 5) {
        console.log(`    ... e mais ${entity.data.errors.length - 5} erros`);
      }
    }
  }
  
  const totalSuccess = Object.values(report).reduce((sum, r) => sum + r.success, 0);
  const totalFailed = Object.values(report).reduce((sum, r) => sum + r.failed, 0);
  
  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`TOTAL: ${totalSuccess} registros migrados com sucesso`);
  if (totalFailed > 0) {
    console.log(`       ${totalFailed} registros falharam`);
  }
  console.log('═══════════════════════════════════════════════════════\n');
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  
  console.log('\n🚀 MIGRAÇÃO DE BANCO DE DADOS - GSA');
  console.log('═══════════════════════════════════════════════════════\n');
  
  if (dryRun) {
    console.log('⚠️  MODO DRY RUN ATIVADO - Nenhum dado será inserido\n');
  }
  
  try {
    // Conectar aos bancos
    const oldDb = await connectToOldDatabase();
    const newDb = await connectToNewDatabase();
    
    console.log('🔄 Iniciando migração...\n');
    console.log('═══════════════════════════════════════════════════════\n');
    
    // Migrar na ordem correta (respeitando foreign keys)
    await migrateUsers(oldDb, newDb, dryRun);
    await migrateClients(oldDb, newDb, dryRun);
    await migrateServiceOrders(oldDb, newDb, dryRun);
    await migrateBudgets(oldDb, newDb, dryRun);
    await migrateFinancialRecords(oldDb, newDb, dryRun);
    await migrateSchedules(oldDb, newDb, dryRun);
    await migratePaymentRequests(oldDb, newDb, dryRun);
    
    // Imprimir relatório
    await printReport();
    
    if (dryRun) {
      console.log('✅ Simulação concluída! Execute sem --dry-run para fazer a migração real.\n');
    } else {
      console.log('✅ Migração concluída com sucesso!\n');
    }
    
  } catch (error) {
    console.error('\n❌ ERRO FATAL durante a migração:', error);
    process.exit(1);
  }
}

main();
