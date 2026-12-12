import { AsyncLocalStorage } from "node:async_hooks";
import type { QueryResultRow } from "pg";
import { db } from "@/lib/db";
import { execute as pgExecute, many as pgMany, one as pgOne, transaction as pgTransaction } from "@/lib/postgres-db";

type Params = readonly unknown[] | Record<string, unknown>;
const postgres = () => Boolean(process.env.DATABASE_URL);
const sqliteTransaction = new AsyncLocalStorage<boolean>();
let sqliteQueue: Promise<void> = Promise.resolve();

async function withSqliteLock<T>(work: () => T): Promise<T> {
  let release!: () => void;
  const previous = sqliteQueue;
  sqliteQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try { return work(); } finally { release(); }
}

function sqliteCall(sql: string, params: Params, method: "get" | "all" | "run") {
  const statement = db.prepare(sql);
  const callable = statement[method] as (...args: unknown[]) => unknown;
  return Array.isArray(params) ? callable.apply(statement, params) : callable.call(statement, params);
}

async function sqliteRead<T>(sql: string, params: Params, method: "get" | "all" | "run"): Promise<T> {
  const work = () => sqliteCall(sql, params, method) as T;
  return sqliteTransaction.getStore() ? work() : withSqliteLock(work);
}

export async function many<Row extends QueryResultRow = Record<string, unknown>>(sql: string, params: Params = []): Promise<Row[]> {
  if (postgres()) return pgMany<Row>(sql, params);
  return sqliteRead<Row[]>(sql, params, "all");
}

export async function one<Row extends QueryResultRow = Record<string, unknown>>(sql: string, params: Params = []): Promise<Row | undefined> {
  if (postgres()) return pgOne<Row>(sql, params);
  return sqliteRead<Row | undefined>(sql, params, "get");
}

export async function run(sql: string, params: Params = []): Promise<{ changes: number }> {
  if (postgres()) return pgExecute(sql, params);
  return sqliteRead<{ changes: number }>(sql, params, "run");
}

/** Transaction callback queries use one PostgreSQL client or a serialized SQLite transaction. */
export async function inTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (postgres()) return pgTransaction(work);
  if (sqliteTransaction.getStore()) throw new Error("Nested database transactions are not supported.");
  return withSqliteLock(async () => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = await sqliteTransaction.run(true, work);
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  });
}
