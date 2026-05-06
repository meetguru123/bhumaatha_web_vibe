/**
 * Bhumaatha — Promote a user to admin role
 * Usage: node scripts/make-admin.mjs <email-or-phone>
 * Example: node scripts/make-admin.mjs admin@bhumaatha.com
 * Example: node scripts/make-admin.mjs +919876543210
 */

import pg from "pg";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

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
const identifier = process.argv[2];

if (!identifier) {
  console.error("Usage: node scripts/make-admin.mjs <email-or-phone>");
  process.exit(1);
}

const { Client } = pg;

async function makeAdmin() {
  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    let result;

    if (identifier.includes("@")) {
      // Email lookup via auth.users join
      result = await client.query(`
        UPDATE public.profiles p
        SET role = 'admin', updated_at = NOW()
        FROM auth.users u
        WHERE u.id = p.id
          AND u.email = $1
        RETURNING p.id, p.full_name, p.role
      `, [identifier]);
    } else {
      // Phone lookup
      result = await client.query(`
        UPDATE public.profiles
        SET role = 'admin', updated_at = NOW()
        WHERE phone = $1
        RETURNING id, full_name, role
      `, [identifier]);
    }

    if (result.rowCount === 0) {
      console.error(`❌ No user found with identifier: ${identifier}`);
      console.log("ℹ️  Make sure the user has signed up first via the login page.");
    } else {
      const user = result.rows[0];
      console.log(`✅ User promoted to admin:`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Name: ${user.full_name ?? "(no name yet)"}`);
      console.log(`   Role: ${user.role}`);
    }
  } finally {
    await client.end();
  }
}

makeAdmin().catch(console.error);
