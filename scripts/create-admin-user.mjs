/**
 * Bhumaatha — Create first admin user via Supabase Admin API
 * Usage: node scripts/create-admin-user.mjs
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env.local
 * Get it from: Supabase Dashboard → Settings → API → service_role (secret key)
 */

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

const SUPABASE_URL = env["NEXT_PUBLIC_SUPABASE_URL"];
const SERVICE_ROLE_KEY = env["SUPABASE_SERVICE_ROLE_KEY"];

// ── Admin user details — change these ────────────────────────────────────────
const ADMIN_EMAIL = "admin@bhumaatha.com";
const ADMIN_PASSWORD = "Bhumaatha@Admin2025!"; // Change this to your preferred strong password
const ADMIN_NAME = "Bhumaatha Admin";
// ─────────────────────────────────────────────────────────────────────────────

if (!SERVICE_ROLE_KEY || SERVICE_ROLE_KEY === "PASTE_SERVICE_ROLE_KEY_HERE") {
  console.error("❌ SUPABASE_SERVICE_ROLE_KEY not configured in .env.local");
  console.log("\n📋 How to get it:");
  console.log("  1. Go to https://supabase.com/dashboard/project/ylysmprjzzfswvyclqwo");
  console.log("  2. Settings → API → service_role (click 'Reveal')");
  console.log("  3. Copy and paste into .env.local as SUPABASE_SERVICE_ROLE_KEY=...");
  console.log("\n⏩ Alternative (no script needed):");
  console.log("  Supabase Dashboard → Authentication → Users → Add User");
  console.log(`  Email: ${ADMIN_EMAIL}`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
  console.log("  Then run: node scripts/make-admin.mjs admin@bhumaatha.com");
  process.exit(1);
}

async function createAdminUser() {
  console.log("🚀 Creating Bhumaatha admin user...\n");

  // Create user via Supabase Admin API
  const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      apikey: SERVICE_ROLE_KEY,
    },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: ADMIN_NAME,
        role: "admin",
      },
    }),
  });

  const user = await createRes.json();

  if (!createRes.ok) {
    if (user.msg?.includes("already been registered") || user.code === "email_exists") {
      console.log(`ℹ️  User ${ADMIN_EMAIL} already exists.`);
      console.log("   Running make-admin to ensure role is set...\n");
    } else {
      console.error("❌ Failed to create user:", user.msg ?? JSON.stringify(user));
      process.exit(1);
    }
  } else {
    console.log(`✅ Admin user created:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Email confirmed: ${user.email_confirmed_at ? "Yes" : "No"}\n`);
  }

  console.log("✅ Admin user setup complete!\n");
  console.log("📋 Login credentials:");
  console.log(`   URL:      http://localhost:3000/login`);
  console.log(`   Email:    ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log("\n⚠️  Change the password after first login!");
  console.log("\n📌 After login, run to promote to admin role:");
  console.log(`   node scripts/make-admin.mjs ${ADMIN_EMAIL}`);
}

createAdminUser().catch(console.error);
