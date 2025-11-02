import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as schema from './shared/schema';
import * as fs from 'fs';

if (!process.env.TURSO_DATABASE_URL) {
  throw new Error("TURSO_DATABASE_URL não está configurada");
}

if (!process.env.TURSO_AUTH_TOKEN) {
  throw new Error("TURSO_AUTH_TOKEN não está configurado");
}

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const db = drizzle(client, { schema });

interface RestoreData {
  serviceOrders: Array<{ id: number; images: string }>;
  budgets: Array<{ id: number; images: string }>;
}

async function restoreImages() {
  console.log('🔄 Iniciando restauração de imagens...\n');

  // Ler dados de restauração
  const restoreData: RestoreData = JSON.parse(
    fs.readFileSync('restore_images_data.json', 'utf8')
  );

  console.log(`📊 Dados carregados:`);
  console.log(`   - Service Orders com imagens: ${restoreData.serviceOrders.length}`);
  console.log(`   - Budgets com imagens: ${restoreData.budgets.length}\n`);

  let soRestored = 0;
  let soNotFound = 0;
  let soErrors = 0;

  // Restaurar Service Orders
  console.log('📦 Restaurando Service Orders...');
  for (const item of restoreData.serviceOrders) {
    try {
      // Verificar se o registro existe
      const existing = await db.select({ id: schema.serviceOrders.id })
        .from(schema.serviceOrders)
        .where(eq(schema.serviceOrders.id, item.id))
        .limit(1);

      if (existing.length === 0) {
        console.log(`   ⚠️  OS #${item.id} não existe no banco atual - IGNORADO`);
        soNotFound++;
        continue;
      }

      // Atualizar SOMENTE o campo images
      await db.update(schema.serviceOrders)
        .set({ images: item.images })
        .where(eq(schema.serviceOrders.id, item.id));

      soRestored++;
      if (soRestored % 20 === 0) {
        console.log(`   ✓ ${soRestored} Service Orders restauradas...`);
      }
    } catch (error) {
      console.error(`   ❌ Erro ao restaurar OS #${item.id}:`, error);
      soErrors++;
    }
  }

  let budgetsRestored = 0;
  let budgetsNotFound = 0;
  let budgetsErrors = 0;

  // Restaurar Budgets
  console.log('\n📋 Restaurando Budgets...');
  for (const item of restoreData.budgets) {
    try {
      // Verificar se o registro existe
      const existing = await db.select({ id: schema.budgets.id })
        .from(schema.budgets)
        .where(eq(schema.budgets.id, item.id))
        .limit(1);

      if (existing.length === 0) {
        console.log(`   ⚠️  Budget #${item.id} não existe no banco atual - IGNORADO`);
        budgetsNotFound++;
        continue;
      }

      // Atualizar SOMENTE o campo images
      await db.update(schema.budgets)
        .set({ images: item.images })
        .where(eq(schema.budgets.id, item.id));

      budgetsRestored++;
      if (budgetsRestored % 10 === 0) {
        console.log(`   ✓ ${budgetsRestored} Budgets restaurados...`);
      }
    } catch (error) {
      console.error(`   ❌ Erro ao restaurar Budget #${item.id}:`, error);
      budgetsErrors++;
    }
  }

  // Relatório final
  console.log('\n' + '='.repeat(60));
  console.log('✅ RESTAURAÇÃO CONCLUÍDA!\n');
  console.log('SERVICE ORDERS:');
  console.log(`   ✓ Restauradas: ${soRestored}`);
  console.log(`   ⚠️  Não encontradas: ${soNotFound}`);
  console.log(`   ❌ Erros: ${soErrors}`);
  console.log('\nBUDGETS:');
  console.log(`   ✓ Restaurados: ${budgetsRestored}`);
  console.log(`   ⚠️  Não encontrados: ${budgetsNotFound}`);
  console.log(`   ❌ Erros: ${budgetsErrors}`);
  console.log('\n' + '='.repeat(60));
  console.log('\n💡 IMPORTANTE: Nenhuma OS ou Budget foi excluída!');
  console.log('   Apenas o campo "images" foi atualizado nos registros existentes.\n');
}

restoreImages()
  .then(() => {
    console.log('🎉 Processo finalizado com sucesso!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erro fatal durante a restauração:', error);
    process.exit(1);
  });
