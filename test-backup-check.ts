import { checkIfBackupNeeded } from './server/backup-scheduler';

async function test() {
  console.log('🔍 Testando verificação de backup...\n');
  
  const result = await checkIfBackupNeeded();
  
  console.log('Resultado:');
  console.log('─────────────────────────────────────');
  console.log(`Backup necessário: ${result.needed ? '✅ SIM' : '❌ NÃO'}`);
  console.log(`Razão: ${result.reason}`);
  if (result.lastBackup) {
    console.log(`Último backup: ${result.lastBackup}`);
  }
  if (result.latestChange) {
    console.log(`Última modificação: ${result.latestChange}`);
  }
  console.log('─────────────────────────────────────\n');
  
  process.exit(0);
}

test().catch(error => {
  console.error('Erro:', error);
  process.exit(1);
});
