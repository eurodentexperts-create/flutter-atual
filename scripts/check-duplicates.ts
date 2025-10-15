import { createClient } from '@libsql/client';

async function checkDuplicates() {
  const db = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  });

  console.log('🔍 Verificando duplicatas...\n');

  // Contar total de ordens
  const totalResult = await db.execute('SELECT COUNT(*) as total FROM service_orders');
  const total = totalResult.rows[0].total;
  
  console.log(`Total de ordens no banco: ${total}`);

  // Buscar todas as ordens
  const ordersResult = await db.execute(`
    SELECT id, client_id, technician_id, vehicle, plate, chassis, service_type, status, date, created_at
    FROM service_orders
    ORDER BY created_at DESC
  `);

  const orders = ordersResult.rows;
  
  // Agrupar por características únicas (ignorando ID e createdAt)
  const groupedOrders = new Map<string, any[]>();
  
  for (const order of orders) {
    // Criar chave única baseada em características da ordem
    const key = `${order.client_id}|${order.technician_id}|${order.vehicle}|${order.plate}|${order.chassis}|${order.service_type}|${order.date}`;
    
    if (!groupedOrders.has(key)) {
      groupedOrders.set(key, []);
    }
    groupedOrders.get(key)!.push(order);
  }

  // Encontrar duplicatas
  const duplicates: any[] = [];
  let duplicateCount = 0;
  
  for (const [key, group] of groupedOrders) {
    if (group.length > 1) {
      duplicates.push({
        key,
        count: group.length,
        orders: group
      });
      duplicateCount += group.length - 1; // Contar apenas as duplicatas extras
    }
  }

  console.log(`\nOrdens únicas: ${groupedOrders.size}`);
  console.log(`Grupos com duplicatas: ${duplicates.length}`);
  console.log(`Total de registros duplicados: ${duplicateCount}\n`);

  if (duplicates.length > 0) {
    console.log('📋 Exemplos de duplicatas encontradas:\n');
    
    for (let i = 0; i < Math.min(5, duplicates.length); i++) {
      const dup = duplicates[i];
      console.log(`Grupo ${i + 1}: ${dup.count} registros duplicados`);
      console.log(`  Veículo: ${dup.orders[0].vehicle}`);
      console.log(`  Placa: ${dup.orders[0].plate}`);
      console.log(`  IDs duplicados: ${dup.orders.map((o: any) => o.id).join(', ')}`);
      console.log('');
    }
    
    console.log('\n⚠️  Para remover as duplicatas, execute: npx tsx scripts/remove-duplicates.ts\n');
  } else {
    console.log('✅ Nenhuma duplicata encontrada!\n');
  }
}

checkDuplicates().catch(console.error);
