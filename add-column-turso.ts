import { createClient } from "@libsql/client";
import * as dotenv from "dotenv";

dotenv.config();

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function addColumn() {
  try {
    console.log("🔍 Checking if revoked_at column exists...");
    
    const tableInfo = await client.execute("PRAGMA table_info(refresh_tokens)");
    const columns = tableInfo.rows.map((row: any) => row.name);
    
    console.log("Existing columns:", columns);
    
    if (columns.includes("revoked_at")) {
      console.log("✅ Column 'revoked_at' already exists!");
      return;
    }
    
    console.log("➕ Adding revoked_at column...");
    await client.execute("ALTER TABLE refresh_tokens ADD COLUMN revoked_at INTEGER");
    
    console.log("✅ Column 'revoked_at' added successfully!");
  } catch (error) {
    console.error("❌ Error:", error);
    throw error;
  } finally {
    client.close();
  }
}

addColumn();
