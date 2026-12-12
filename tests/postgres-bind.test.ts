import { describe, expect, it } from "vitest";
import { bindParameters } from "@/lib/postgres-db";

describe("legacy SQLite parameter binding for PostgreSQL migration", () => {
  it("binds positional parameters in order", () => {
    expect(bindParameters("SELECT * FROM projects WHERE id = ? AND published = ?", ["prj_1", 1])).toEqual({
      text: "SELECT * FROM projects WHERE id = $1 AND published = $2",
      values: ["prj_1", 1],
    });
  });

  it("binds named parameters and repeats them safely", () => {
    expect(bindParameters("UPDATE users SET name = @name WHERE id = @id OR email = @email", {
      name: "A", id: "u1", email: "a@example.test",
    })).toEqual({
      text: "UPDATE users SET name = $1 WHERE id = $2 OR email = $3",
      values: ["A", "u1", "a@example.test"],
    });
  });

  it("does not rewrite marker-like text inside literals or comments", () => {
    expect(bindParameters("SELECT '?' AS q, \"@name\" FROM x -- @ignored\nWHERE id = ?", ["id"])).toEqual({
      text: "SELECT '?' AS q, \"@name\" FROM x -- @ignored\nWHERE id = $1",
      values: ["id"],
    });
  });

  it("rejects missing named values and a positional count mismatch", () => {
    expect(() => bindParameters("SELECT @id", {})).toThrow("Missing SQL parameter: id");
    expect(() => bindParameters("SELECT ?", [])).toThrow("parameter count mismatch");
  });
});
