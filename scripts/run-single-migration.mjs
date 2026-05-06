import pg from "pg";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const envContent = readFileSync(join(__dirname, "../.env.local"), "utf-8");
const env = Object.fromEntries(
  envContent.split("\n").filter(l => l && !l.startsWith("#"))
    .map(l => { const i = l.indexOf("="); return [l.slice(0,i).trim(), l.slice(i+1).trim()]; })
    .filter(([k]) => k)
);

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/run-single-migration.mjs <filename>"); process.exit(1); }

const { Client } = pg;
const client = new Client({ connectionString: env["DATABASE_URL"], ssl: { rejectUnauthorized: false } });
await client.connect();
const sql = readFileSync(join(__dirname, "../supabase/migrations", file), "utf-8");
const res = await client.query(sql);
const rows = Array.isArray(res) ? res[res.length-1]?.rows : res?.rows;
console.log(rows?.[0]?.status ?? `✅ ${file} applied`);
await client.end();
