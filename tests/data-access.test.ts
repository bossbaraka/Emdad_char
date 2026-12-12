import { describe, expect, it } from "vitest";
import { inTransaction, many, one, run } from "@/lib/data-access";
import { db } from "@/lib/db";

describe("database abstraction (SQLite local fallback)", () => {
  it("exposes a consistent async read/write API", async () => {
    const result = await one<{ value: number }>("SELECT ? AS value", [7]);
    expect(result?.value).toBe(7);
    expect(await many<{ value: number }>("SELECT ? AS value UNION ALL SELECT ? AS value", [2, 3])).toEqual([
      { value: 2 }, { value: 3 },
    ]);
  });

  it("rolls back an awaited transaction on failure", async () => {
    db.exec("CREATE TEMP TABLE IF NOT EXISTS data_access_test (value INTEGER)");
    await run("DELETE FROM data_access_test");
    await expect(inTransaction(async () => {
      await run("INSERT INTO data_access_test (value) VALUES (?)", [1]);
      throw new Error("rollback");
    })).rejects.toThrow("rollback");
    expect(await one<{ count: number }>("SELECT COUNT(*) AS count FROM data_access_test")).toEqual({ count: 0 });
  });
});
