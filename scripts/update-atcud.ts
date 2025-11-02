import { db } from '../server/db';
import { companySettings } from '../shared/schema';
import { sql } from 'drizzle-orm';

async function updateATCUDSettings() {
  try {
    console.log('🔄 Atualizando configurações ATCUD...');
    
    // Check if company_settings exists
    const existing = await db.select().from(companySettings).limit(1);
    
    if (existing.length === 0) {
      console.log('❌ Nenhuma configuração encontrada. Configure a empresa primeiro.');
      process.exit(1);
    }
    
    // Update with new ATCUD values
    const result = await db.update(companySettings)
      .set({
        atcudValidationCodeFT: 'J6FVVK7K',
        atcudSeriesFT: 'GSA-FT2025',
        nextInvoiceNumberFT: 43,
        
        atcudValidationCodeFR: 'J6FRVKG5',
        atcudSeriesFR: 'GSA-FR2025',
        nextInvoiceNumberFR: 18,
        
        atcudValidationCodeNC: 'J6F4VKGT',
        atcudSeriesNC: 'GSA-NC2025',
        nextInvoiceNumberNC: 17,
        
        atcudValidationCodeND: 'J6FMVKG2',
        atcudSeriesND: 'GSA-ND2025',
        nextInvoiceNumberND: 1,
      })
      .where(sql`id = (SELECT MIN(id) FROM ${companySettings})`)
      .returning();
    
    console.log('✅ Configurações ATCUD atualizadas com sucesso!');
    console.log('\n📋 Resumo:');
    console.log('  FT (Fatura): GSA-FT2025 | Código: J6FVVK7K | Próximo: 43');
    console.log('  FR (Fatura-recibo): GSA-FR2025 | Código: J6FRVKG5 | Próximo: 18');
    console.log('  NC (Nota de crédito): GSA-NC2025 | Código: J6F4VKGT | Próximo: 17');
    console.log('  ND (Nota de débito): GSA-ND2025 | Código: J6FMVKG2 | Próximo: 1');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao atualizar configurações ATCUD:', error);
    process.exit(1);
  }
}

updateATCUDSettings();
