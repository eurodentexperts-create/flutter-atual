import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./shared/schema";
import * as fs from "fs";
import * as dotenv from "dotenv";

dotenv.config();

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const db = drizzle(client, { schema });

async function migrate() {
  try {
    console.log("🚀 Starting migration to Turso...\n");

    // Criar tabelas (o Drizzle vai criar automaticamente quando tentarmos inserir)
    console.log("📋 Creating tables...");
    
    // Ler backup
    console.log("📂 Reading backup file...");
    const backupFile = JSON.parse(
      fs.readFileSync("backups/backup-2025-10-13T18-07-54-961Z.json", "utf-8")
    );
    const backup = backupFile.data; // Os dados estão dentro de 'data'
    
    console.log("📊 Backup stats:");
    console.log("  - Users:", backup.users?.length || 0);
    console.log("  - Clients:", backup.clients?.length || 0);
    console.log("  - Service Orders:", backup.serviceOrders?.length || 0);
    console.log("  - Budgets:", backup.budgets?.length || 0);
    console.log("  - Financial Records:", backup.financialRecords?.length || 0);
    console.log("  - Payment Requests:", backup.paymentRequests?.length || 0);
    console.log("  - Audit Logs:", backup.auditLogs?.length || 0);
    console.log("  - Invoices:", backup.invoices?.length || 0);
    console.log("  - Company Settings:", backup.companySettings?.length || 0);
    console.log("  - Schedules:", backup.schedules?.length || 0);
    
    // Importar dados
    console.log("\n💾 Importing data...");
    
    if (backup.users?.length) {
      console.log("  → Inserting users...");
      const users = backup.users.map((u: any) => ({
        ...u,
        password: u.password || '$2a$10$defaulthash', // Hash temporário
        createdAt: u.createdAt ? new Date(u.createdAt) : new Date()
      }));
      await db.insert(schema.users).values(users);
    }
    
    if (backup.clients?.length) {
      console.log("  → Inserting clients...");
      const clients = backup.clients.map((c: any) => ({
        ...c,
        createdAt: c.createdAt ? new Date(c.createdAt) : new Date()
      }));
      await db.insert(schema.clients).values(clients);
    }
    
    if (backup.serviceOrders?.length) {
      console.log("  → Inserting service orders...");
      const serviceOrders = backup.serviceOrders.map((so: any) => ({
        ...so,
        date: so.date ? new Date(so.date) : new Date(),
        createdAt: so.createdAt ? new Date(so.createdAt) : new Date()
      }));
      // Inserir em lotes para evitar timeout
      const batchSize = 50;
      for (let i = 0; i < serviceOrders.length; i += batchSize) {
        const batch = serviceOrders.slice(i, i + batchSize);
        await db.insert(schema.serviceOrders).values(batch);
        console.log(`    ✓ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(serviceOrders.length / batchSize)}`);
      }
    }
    
    if (backup.budgets?.length) {
      console.log("  → Inserting budgets...");
      const budgets = backup.budgets.map((b: any) => ({
        ...b,
        date: b.date ? new Date(b.date) : new Date(),
        createdAt: b.createdAt ? new Date(b.createdAt) : new Date()
      }));
      await db.insert(schema.budgets).values(budgets);
    }
    
    if (backup.financialRecords?.length) {
      console.log("  → Inserting financial records...");
      const financialRecords = backup.financialRecords.map((fr: any) => ({
        ...fr,
        date: fr.date ? new Date(fr.date) : new Date(),
        createdAt: fr.createdAt ? new Date(fr.createdAt) : new Date()
      }));
      await db.insert(schema.financialRecords).values(financialRecords);
    }
    
    if (backup.paymentRequests?.length) {
      console.log("  → Inserting payment requests...");
      const paymentRequests = backup.paymentRequests.map((pr: any) => ({
        ...pr,
        requestDate: pr.requestDate ? new Date(pr.requestDate) : new Date(),
        reviewDate: pr.reviewDate ? new Date(pr.reviewDate) : null,
        createdAt: pr.createdAt ? new Date(pr.createdAt) : new Date()
      }));
      await db.insert(schema.paymentRequests).values(paymentRequests);
    }
    
    if (backup.schedules?.length) {
      console.log("  → Inserting schedules...");
      const schedules = backup.schedules.map((s: any) => ({
        ...s,
        date: s.date ? new Date(s.date) : new Date(),
        createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
        updatedAt: s.updatedAt ? new Date(s.updatedAt) : new Date()
      }));
      await db.insert(schema.schedules).values(schedules);
    }
    
    if (backup.companySettings?.length) {
      console.log("  → Inserting company settings...");
      await db.insert(schema.companySettings).values(backup.companySettings);
    }
    
    if (backup.invoices?.length) {
      console.log("  → Inserting invoices...");
      await db.insert(schema.invoices).values(backup.invoices);
    }
    
    if (backup.auditLogs?.length) {
      console.log("  → Inserting audit logs...");
      const auditLogs = backup.auditLogs.map((al: any) => ({
        ...al,
        createdAt: al.createdAt ? new Date(al.createdAt) : new Date()
      }));
      // Inserir em lotes grandes
      const batchSize = 100;
      for (let i = 0; i < auditLogs.length; i += batchSize) {
        const batch = auditLogs.slice(i, i + batchSize);
        await db.insert(schema.auditLogs).values(batch);
        console.log(`    ✓ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(auditLogs.length / batchSize)}`);
      }
    }
    
    // Criar tabela refresh_tokens (nova)
    console.log("\n🔑 Creating refresh_tokens table...");
    await client.execute(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at INTEGER NOT NULL,
        revoked_at INTEGER,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    console.log("\n✅ Migration completed successfully!");
    console.log("🎉 Your data has been restored to Turso!");
    
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    throw error;
  } finally {
    client.close();
  }
}

migrate();
