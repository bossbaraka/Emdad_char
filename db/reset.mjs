/*
 * Development database reset.
 *
 * Deletes the local SQLite file so the schema and demo content can be rebuilt.
 * Refuses to run in production, because "reset" on a live service means losing
 * every donation, beneficiary record and audit entry in one command.
 */
import fs from "node:fs";
import path from "node:path";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to delete the database in production. Run this only on a development machine.");
  process.exit(1);
}

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "emdad.db");
for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
  if (fs.existsSync(file)) {
    fs.rmSync(file);
    console.log(`[reset] removed ${path.relative(process.cwd(), file)}`);
  }
}
