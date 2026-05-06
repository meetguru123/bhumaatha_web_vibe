/**
 * Bhumaatha — Run SQL migrations against Supabase PostgreSQL
 * Usage: node scripts/run-migration.mjs
 */

import pg from "pg";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load env from .env.local
const envPath = join(__dirname, "../.env.local");
const envContent = readFileSync(envPath, "utf-8");
const env = Object.fromEntries(
  envContent
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const idx = line.indexOf("=");
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    })
    .filter(([k]) => k)
);

const DATABASE_URL = env["DATABASE_URL"];

if (!DATABASE_URL || DATABASE_URL.includes("placeholder")) {
  console.error("❌ DATABASE_URL not set in .env.local");
  process.exit(1);
}

const { Client } = pg;

async function runMigrations() {
  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("🔌 Connecting to Supabase PostgreSQL...");
    await client.connect();
    console.log("✅ Connected!\n");

    const migrationFiles = ["001_initial_schema.sql", "002_fix_trigger.sql"];

    for (const file of migrationFiles) {
      const filePath = join(__dirname, "../supabase/migrations", file);
      const sql = readFileSync(filePath, "utf-8");

      console.log(`📄 Running migration: ${file}`);
      const result = await client.query(sql);

      // Print the final status message from the migration
      const statusRow = Array.isArray(result)
        ? result[result.length - 1]?.rows?.[0]
        : result?.rows?.[0];

      if (statusRow?.status) {
        console.log(`✅ ${statusRow.status}\n`);
      } else {
        console.log(`✅ ${file} completed\n`);
      }
    }

    console.log("🎉 All migrations completed successfully!");
    console.log("\n📋 Next steps:");
    console.log("  1. Go to Supabase Dashboard → Authentication → Users → Add User");
    console.log("     (email: admin@bhumaatha.com, set a strong password)");
    console.log("  2. Then run: node scripts/make-admin.mjs admin@bhumaatha.com");
    console.log("  3. Or run SQL: UPDATE public.profiles SET role = 'admin' WHERE id = '<your-user-id>';");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    if (err.message.includes("already exists")) {
      console.log("ℹ️  Some objects already exist — migration may have been partially run before. This is safe.");
    }
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
