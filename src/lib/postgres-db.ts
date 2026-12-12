import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

const connectionContext = new AsyncLocalStorage<PoolClient>();
let pool: Pool | undefined;

function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for PostgreSQL access.");
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX ?? 10),
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
      application_name: "emdad-char",
    });
    pool.on("error", (error) => console.error("[postgres] idle client error", error));
  }
  return pool;
}

/** Convert legacy SQLite placeholders into PostgreSQL parameters, preserving quoted strings/comments. */
export function bindParameters(sql: string, input: readonly unknown[] | Record<string, unknown> = []) {
  const values: unknown[] = [];
  const named = !Array.isArray(input) ? input as Record<string, unknown> : null;
  let output = "";
  let index = 0;
  let state: "normal" | "single" | "double" | "line-comment" | "block-comment" = "normal";

  while (index < sql.length) {
    const char = sql[index];
    const next = sql[index + 1];

    if (state === "single") {
      output += char;
      if (char === "'" && next === "'") { output += next; index += 2; continue; }
      if (char === "'") state = "normal";
      index += 1;
      continue;
    }
    if (state === "double") {
      output += char;
      if (char === '"' && next === '"') { output += next; index += 2; continue; }
      if (char === '"') state = "normal";
      index += 1;
      continue;
    }
    if (state === "line-comment") {
      output += char;
      if (char === "\n") state = "normal";
      index += 1;
      continue;
    }
    if (state === "block-comment") {
      output += char;
      if (char === "*" && next === "/") { output += next; index += 2; state = "normal"; continue; }
      index += 1;
      continue;
    }

    if (char === "'" ) { state = "single"; output += char; index += 1; continue; }
    if (char === '"') { state = "double"; output += char; index += 1; continue; }
    if (char === "-" && next === "-") { state = "line-comment"; output += "--"; index += 2; continue; }
    if (char === "/" && next === "*") { state = "block-comment"; output += "/*"; index += 2; continue; }

    if (char === "?" && !named) {
      values.push((input as readonly unknown[])[values.length]);
      output += `$${values.length}`;
      index += 1;
      continue;
    }
    if (char === "@" && named) {
      const match = sql.slice(index + 1).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (match) {
        const key = match[0];
        if (!(key in named)) throw new Error(`Missing SQL parameter: ${key}`);
        values.push(named[key]);
        output += `$${values.length}`;
        index += key.length + 1;
        continue;
      }
    }
    output += char;
    index += 1;
  }

  if (!named && values.length !== input.length) {
    throw new Error(`SQL parameter count mismatch: expected ${values.length}, received ${input.length}.`);
  }
  return { text: output, values };
}

async function queryRows<Row extends QueryResultRow>(sql: string, params: readonly unknown[] | Record<string, unknown> = []): Promise<QueryResult<Row>> {
  const bound = bindParameters(sql, params);
  const client = connectionContext.getStore();
  return client ? client.query<Row>(bound.text, bound.values) : getPool().query<Row>(bound.text, bound.values);
}

export async function many<Row extends QueryResultRow>(sql: string, params: readonly unknown[] | Record<string, unknown> = []): Promise<Row[]> {
  const result = await queryRows<Row>(sql, params);
  return result.rows;
}

export async function one<Row extends QueryResultRow>(sql: string, params: readonly unknown[] | Record<string, unknown> = []): Promise<Row | undefined> {
  const result = await queryRows<Row>(sql, params);
  return result.rows[0];
}

export async function execute(sql: string, params: readonly unknown[] | Record<string, unknown> = []): Promise<{ changes: number }> {
  const result = await queryRows(sql, params);
  return { changes: result.rowCount ?? 0 };
}

/** Run all awaited queries in the callback on one connection and one transaction. */
export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  if (connectionContext.getStore()) throw new Error("Nested PostgreSQL transactions are not supported.");
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await connectionContext.run(client, work);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* Preserve the original failure. */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function closePostgresPool() {
  if (!pool) return;
  const current = pool;
  pool = undefined;
  await current.end();
}
