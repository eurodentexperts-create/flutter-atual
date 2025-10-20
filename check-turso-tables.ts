import { createClient } from "@libsql/client";
import * as dotenv from "dotenv";

dotenv.config();

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function checkTables() {
  try {
    console.log("🔍 Checking Turso database...");
    console.log("URL:", process.env.TURSO_DATABASE_URL);
    
    const result = await client.execute(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );
    
    console.log("\n📋 Tables in database:");
    result.rows.forEach((row: any) => {
      console.log("  -", row.name);
    });
    
    console.log("\n✅ Total tables:", result.rows.length);
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    client.close();
  }
}

checkTables();
