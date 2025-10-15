import { createClient } from '@libsql/client';

async function checkFinancialData() {
  const db = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  });

  console.log('💰 Verificando dados financeiros...\n');

  // Contar registros financeiros
  const countResult = await db.execute('SELECT COUNT(*) as total FROM financial_records');
  const total = countResult.rows[0].total;
  
  console.log(`Total de registros financeiros: ${total}\n`);

  // Buscar alguns exemplos
  const samplesResult = await db.execute(`
    SELECT id, type, amount, description, category, user_id, date, created_at
    FROM financial_records
    ORDER BY created_at DESC
    LIMIT 10
  `);

  console.log('📋 Últimos 10 registros:\n');
  
  for (const record of samplesResult.rows) {
    const date = new Date((record.date as number) * 1000);
    console.log(`ID: ${record.id}`);
    console.log(`  Tipo: ${record.type}`);
    console.log(`  Valor: €${record.amount}`);
    console.log(`  Descrição: ${record.description}`);
    console.log(`  Categoria: ${record.category || 'N/A'}`);
    console.log(`  User ID: ${record.user_id}`);
    console.log(`  Data: ${date.toLocaleDateString('pt-BR')}`);
    console.log('');
  }

  // Verificar por tipo
  const typeResult = await db.execute(`
    SELECT type, COUNT(*) as count, SUM(amount) as total
    FROM financial_records
    GROUP BY type
  `);

  console.log('📊 Resumo por tipo:\n');
  for (const row of typeResult.rows) {
    console.log(`${row.type}: ${row.count} registros, Total: €${row.total}`);
  }
}

checkFinancialData().catch(console.error);
