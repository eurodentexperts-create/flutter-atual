import { createClient } from '@libsql/client';

async function removeDuplicates() {
  const db = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  });

  console.log('🗑️  Removendo duplicatas...\n');

  // Buscar todas as ordens
  const ordersResult = await db.execute(`
    SELECT id, client_id, technician_id, vehicle, plate, chassis, service_type, status, date, created_at
    FROM service_orders
    ORDER BY created_at DESC
  `);

  const orders = ordersResult.rows;
  console.log(`Total de ordens antes da limpeza: ${orders.length}`);

  // Agrupar por características únicas
  const groupedOrders = new Map<string, any[]>();
  
  for (const order of orders) {
    const key = `${order.client_id}|${order.technician_id}|${order.vehicle}|${order.plate}|${order.chassis}|${order.service_type}|${order.date}`;
    
    if (!groupedOrders.has(key)) {
      groupedOrders.set(key, []);
    }
    groupedOrders.get(key)!.push(order);
  }

  // Encontrar IDs para remover (manter apenas o mais recente de cada grupo)
  const idsToRemove: number[] = [];
  
  for (const [key, group] of groupedOrders) {
    if (group.length > 1) {
      // Ordenar por created_at DESC (mais recente primeiro)
      group.sort((a, b) => {
        const dateA = new Date(a.created_at as number * 1000).getTime();
        const dateB = new Date(b.created_at as number * 1000).getTime();
        return dateB - dateA;
      });
      
      // Manter o primeiro (mais recente), remover o resto
      for (let i = 1; i < group.length; i++) {
        idsToRemove.push(group[i].id as number);
      }
      
      console.log(`Mantendo ordem ID ${group[0].id} (mais recente), removendo ${group.length - 1} duplicata(s)`);
    }
  }

  if (idsToRemove.length === 0) {
    console.log('\n✅ Nenhuma duplicata encontrada!\n');
    return;
  }

  console.log(`\n📋 Total de duplicatas a remover: ${idsToRemove.length}\n`);
  console.log('⚠️  Confirmação necessária!');
  console.log('   Isso vai remover permanentemente os registros duplicados.');
  console.log('   As ordens mais antigas serão removidas, mantendo apenas as mais recentes.\n');
  
  // Remover em lotes de 50
  const batchSize = 50;
  let removed = 0;
  
  for (let i = 0; i < idsToRemove.length; i += batchSize) {
    const batch = idsToRemove.slice(i, i + batchSize);
    const placeholders = batch.map(() => '?').join(',');
    
    await db.execute({
      sql: `DELETE FROM service_orders WHERE id IN (${placeholders})`,
      args: batch
    });
    
    removed += batch.length;
    console.log(`   Removidos ${removed}/${idsToRemove.length} registros...`);
  }

  console.log(`\n✅ Duplicatas removidas com sucesso!`);
  
  // Verificar total final
  const finalResult = await db.execute('SELECT COUNT(*) as total FROM service_orders');
  const finalTotal = finalResult.rows[0].total;
  
  console.log(`\n📊 Resultado:`);
  console.log(`   Antes: ${orders.length} ordens`);
  console.log(`   Removidas: ${removed} duplicatas`);
  console.log(`   Depois: ${finalTotal} ordens únicas\n`);
}

removeDuplicates().catch(console.error);
