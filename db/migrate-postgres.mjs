import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const migrationVersion = "20261212000000_initial_schema";
const migrationFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "supabase", "migrations", `${migrationVersion}.sql`);

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required to run PostgreSQL migrations.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 1_000,
  application_name: "emdad-char-migrations",
});

let client;
try {
  client = await pool.connect();
  await client.query("BEGIN");
  // Serializes migration attempts across deploys/processes.
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["emdad-char-schema-migrations"]);
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await client.query("ALTER TABLE public.schema_migrations ENABLE ROW LEVEL SECURITY");

  const { rowCount } = await client.query(
    "SELECT version FROM public.schema_migrations WHERE version = $1",
    [migrationVersion],
  );
  if (rowCount) {
    console.info(`PostgreSQL migration ${migrationVersion} is already applied.`);
  } else {
    const sql = await readFile(migrationFile, "utf8");
    await client.query(sql);
    await client.query("INSERT INTO public.schema_migrations (version) VALUES ($1)", [migrationVersion]);
    console.info(`Applied PostgreSQL migration ${migrationVersion}.`);
  }

  await client.query("COMMIT");
} catch (error) {
  if (client) {
    try { await client.query("ROLLBACK"); } catch { /* Preserve the original error. */ }
  }
  console.error("PostgreSQL migration failed; transaction rolled back.", error);
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
