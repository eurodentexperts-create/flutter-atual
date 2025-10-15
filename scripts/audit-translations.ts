import fs from 'fs';
import path from 'path';

// Função recursiva para coletar todas as chaves de um objeto
function getAllKeys(obj: any, prefix = ''): string[] {
  const keys: string[] = [];
  
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      keys.push(...getAllKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  
  return keys;
}

function main() {
  const localesDir = path.join(process.cwd(), 'client/src/i18n/locales');
  
  // Carregar arquivos de tradução
  const ptBR = JSON.parse(fs.readFileSync(path.join(localesDir, 'pt-BR.json'), 'utf-8'));
  const de = JSON.parse(fs.readFileSync(path.join(localesDir, 'de.json'), 'utf-8'));
  const es = JSON.parse(fs.readFileSync(path.join(localesDir, 'es.json'), 'utf-8'));
  
  // Coletar todas as chaves
  const ptKeys = new Set(getAllKeys(ptBR));
  const deKeys = new Set(getAllKeys(de));
  const esKeys = new Set(getAllKeys(es));
  
  console.log('\n📊 ESTATÍSTICAS DE TRADUÇÃO\n');
  console.log(`Português (pt-BR): ${ptKeys.size} chaves`);
  console.log(`Alemão (de): ${deKeys.size} chaves`);
  console.log(`Espanhol (es): ${esKeys.size} chaves\n`);
  
  // Chaves faltando no alemão
  const missingInDE = [...ptKeys].filter(key => !deKeys.has(key));
  if (missingInDE.length > 0) {
    console.log(`❌ FALTAM ${missingInDE.length} CHAVES NO ALEMÃO (de.json):\n`);
    missingInDE.slice(0, 20).forEach(key => console.log(`  - ${key}`));
    if (missingInDE.length > 20) {
      console.log(`  ... e mais ${missingInDE.length - 20} chaves\n`);
    } else {
      console.log('');
    }
  } else {
    console.log('✅ Alemão tem todas as chaves do português\n');
  }
  
  // Chaves faltando no espanhol
  const missingInES = [...ptKeys].filter(key => !esKeys.has(key));
  if (missingInES.length > 0) {
    console.log(`❌ FALTAM ${missingInES.length} CHAVES NO ESPANHOL (es.json):\n`);
    missingInES.slice(0, 30).forEach(key => console.log(`  - ${key}`));
    if (missingInES.length > 30) {
      console.log(`  ... e mais ${missingInES.length - 30} chaves\n`);
    } else {
      console.log('');
    }
  } else {
    console.log('✅ Espanhol tem todas as chaves do português\n');
  }
  
  // Chaves extras no alemão
  const extraInDE = [...deKeys].filter(key => !ptKeys.has(key));
  if (extraInDE.length > 0) {
    console.log(`⚠️  Alemão tem ${extraInDE.length} chaves extras:\n`);
    extraInDE.slice(0, 10).forEach(key => console.log(`  + ${key}`));
    if (extraInDE.length > 10) {
      console.log(`  ... e mais ${extraInDE.length - 10} chaves\n`);
    } else {
      console.log('');
    }
  }
  
  // Chaves extras no espanhol
  const extraInES = [...esKeys].filter(key => !ptKeys.has(key));
  if (extraInES.length > 0) {
    console.log(`⚠️  Espanhol tem ${extraInES.length} chaves extras:\n`);
    extraInES.slice(0, 10).forEach(key => console.log(`  + ${key}`));
    if (extraInES.length > 10) {
      console.log(`  ... e mais ${extraInES.length - 10} chaves\n`);
    } else {
      console.log('');
    }
  }
  
  // Salvar lista completa de chaves faltantes
  if (missingInES.length > 0) {
    const output = {
      summary: {
        ptBR: ptKeys.size,
        de: deKeys.size,
        es: esKeys.size,
        missingInDE: missingInDE.length,
        missingInES: missingInES.length
      },
      missingInDE,
      missingInES
    };
    
    fs.writeFileSync(
      'translation-audit-report.json',
      JSON.stringify(output, null, 2)
    );
    console.log('📝 Relatório completo salvo em: translation-audit-report.json\n');
  }
}

main();
