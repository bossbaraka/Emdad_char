import Database from "better-sqlite3";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// SQLite is the self-contained preview mode. Populate it once on a genuinely
// empty database; never overwrite an existing installation or a remote DB.
if (process.env.DATABASE_URL) process.exit(0);
const filename = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "emdad.db");
fs.mkdirSync(path.dirname(filename), { recursive: true });
const db = new Database(filename);
db.exec(fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
const tables = ["organizations", "projects", "programs", "campaigns", "articles", "reports", "donations", "users"];
const empty = tables.every((name) => db.prepare(`SELECT COUNT(*) AS n FROM ${name}`).get().n === 0);
db.close();
if (!empty) process.exit(0);
if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO !== "1") {
  console.log("[demo] Empty SQLite database detected. Set SEED_DEMO=1 to load preview content; no real records were changed.");
  process.exit(0);
}
console.log("[demo] Initializing the empty SQLite database with clearly fictional preview records.");
const result = spawnSync(process.execPath, [path.join(process.cwd(), "db", "seed.mjs")], {
  stdio: "inherit",
  env: { ...process.env, SEED_DEMO: "1", DEMO_RESET: "1" },
});
process.exit(result.status ?? 1);
