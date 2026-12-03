import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { beforeAll } from "vitest";

const dbPath = path.join(os.tmpdir(), `emdad-test-${process.pid}-${Date.now()}.db`);
process.env.DATABASE_PATH = dbPath;

beforeAll(() => {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
});
