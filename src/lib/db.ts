import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "emdad.db");
const SCHEMA_PATH = path.join(process.cwd(), "db", "schema.sql");

type Global = typeof globalThis & { __emdadDb?: Database.Database };
const g = globalThis as Global;

/** Additive migrations for databases created before payment integrity hardening. */
function ensureDonationColumns(database: Database.Database) {
  const columns = database.prepare("PRAGMA table_info(donations)").all() as Array<{ name: string }>;
  const names = new Set(columns.map((column) => column.name));
  const additions: Array<[string, string]> = [
    ["checkout_session_id", "TEXT"],
    ["idempotency_key", "TEXT"],
    ["refunded_amount", "INTEGER NOT NULL DEFAULT 0"],
    ["receipt_attempted_at", "TEXT"],
    ["receipt_sent_at", "TEXT"],
  ];
  for (const [name, definition] of additions) {
    if (!names.has(name)) database.exec(`ALTER TABLE donations ADD COLUMN ${name} ${definition}`);
  }
  database.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_donations_idempotency ON donations(idempotency_key)");
}

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const database = new Database(DB_PATH);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");
  database.exec(schema);
  ensureDonationColumns(database);
  return database;
}

/** Shared SQLite connection (one per process). */
export const db: Database.Database = g.__emdadDb ?? (g.__emdadDb = open());

export const nowIso = () => new Date().toISOString();

export function cuid(prefix = "c"): string {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 10);
  return `${prefix}${t}${r}`;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0600-\u06FF-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || cuid("s");
}

export function rowToBool<T extends Record<string, any>>(row: T, ...keys: (keyof T)[]): T {
  for (const key of keys) if (key in row) (row as any)[key] = row[key] === 1 || row[key] === true;
  return row;
}
