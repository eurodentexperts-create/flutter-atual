import { createClient } from "@libsql/client";
import * as dotenv from "dotenv";

dotenv.config();

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function analyzeDatabase() {
  try {
    console.log("🔍 Analisando banco de dados Turso...");
    console.log("📡 URL:", process.env.TURSO_DATABASE_URL);
    console.log("");
    
    // Listar todas as tabelas
    const tablesResult = await client.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    );
    
    console.log("📋 Tabelas encontradas:", tablesResult.rows.length);
    console.log("");
    
    if (tablesResult.rows.length === 0) {
      console.log("⚠️  NENHUMA TABELA ENCONTRADA!");
      console.log("O banco de dados está completamente vazio.");
      return;
    }
    
    // Contar registros em cada tabela
    console.log("📊 Contagem de registros:\n");
    
    for (const row of tablesResult.rows) {
      const tableName = row.name as string;
      
      try {
        const countResult = await client.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
        const count = countResult.rows[0].count;
        
        // Emoji baseado na quantidade
        let emoji = "✅";
        if (count === 0) emoji = "⚪";
        else if (count > 100) emoji = "🔥";
        
        console.log(`${emoji} ${tableName.padEnd(25)} ${String(count).padStart(6)} registros`);
        
        // Se a tabela tiver dados, mostrar alguns detalhes
        if (count > 0 && ['users', 'clients', 'service_orders', 'budgets'].includes(tableName)) {
          const sampleResult = await client.execute(`SELECT * FROM ${tableName} LIMIT 1`);
          const columns = Object.keys(sampleResult.rows[0] || {});
          console.log(`     └─ Colunas (${columns.length}): ${columns.slice(0, 5).join(', ')}${columns.length > 5 ? '...' : ''}`);
        }
      } catch (error: any) {
        console.log(`❌ ${tableName.padEnd(25)} ERRO: ${error.message}`);
      }
    }
    
    console.log("\n");
    
    // Verificar a tabela refresh_tokens especificamente
    if (tablesResult.rows.some(row => row.name === 'refresh_tokens')) {
      console.log("🔑 Analisando tabela refresh_tokens...\n");
      
      const tableInfo = await client.execute("PRAGMA table_info(refresh_tokens)");
      console.log("   Estrutura da tabela:");
      tableInfo.rows.forEach((col: any) => {
        console.log(`   - ${col.name} (${col.type})${col.notnull ? ' NOT NULL' : ''}${col.dflt_value ? ` DEFAULT ${col.dflt_value}` : ''}`);
      });
      
      const tokensResult = await client.execute("SELECT COUNT(*) as count FROM refresh_tokens");
      const tokenCount = tokensResult.rows[0].count;
      console.log(`\n   Total de tokens: ${tokenCount}`);
      
      if (tokenCount > 0) {
        const activeTokens = await client.execute(
          "SELECT COUNT(*) as count FROM refresh_tokens WHERE revoked_at IS NULL AND expires_at > unixepoch()"
        );
        console.log(`   Tokens ativos: ${activeTokens.rows[0].count}`);
      }
    }
    
    console.log("\n✅ Análise concluída!");
    
  } catch (error: any) {
    console.error("\n❌ Erro ao analisar banco de dados:");
    console.error(error.message);
    
    if (error.message.includes("fetch failed") || error.message.includes("ECONNREFUSED")) {
      console.error("\n⚠️  O servidor Turso parece estar inacessível.");
      console.error("   Pode estar fora do ar ou com problemas de rede.");
    }
  } finally {
    client.close();
  }
}

analyzeDatabase();
