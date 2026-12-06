import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "emdad.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

// Add columns before applying schema indexes: CREATE TABLE IF NOT EXISTS does
// not update an existing table, while its indexes reference the new columns.
const donationsExists = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'donations'").get();
const columns = donationsExists ? db.prepare("PRAGMA table_info(donations)").all() : [];
const names = new Set(columns.map((column) => column.name));
if (donationsExists) {
  for (const [name, definition] of [
    ["checkout_session_id", "TEXT"],
    ["idempotency_key", "TEXT"],
    ["refunded_amount", "INTEGER NOT NULL DEFAULT 0"],
    ["receipt_attempted_at", "TEXT"],
    ["receipt_sent_at", "TEXT"],
  ]) {
    if (!names.has(name)) db.exec(`ALTER TABLE donations ADD COLUMN ${name} ${definition}`);
  }
}
db.exec(fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_donations_idempotency ON donations(idempotency_key)");

console.log("Schema applied to", dbPath);
