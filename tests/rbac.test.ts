import { describe, expect, it, beforeEach } from "vitest";
import { db, nowIso } from "@/lib/db";
import { seedRbac, createUser, findUserByEmail, permissionsForRole, toSessionUser, can, authenticate, createSession, resolveSession, destroySession } from "@/modules/identity/service";
import { PERMISSIONS } from "@/modules/identity/permissions";

describe("role-based access control", () => {
  beforeEach(async () => {
    db.prepare("DELETE FROM sessions").run();
    db.prepare("DELETE FROM users").run();
    db.prepare("DELETE FROM role_permissions").run();
    db.prepare("DELETE FROM roles").run();
    db.prepare("DELETE FROM permissions").run();
    seedRbac();
  });

  // Build a known cast so the suite does not depend on demo seed data.
  async function makeUsers() {
    await createUser({ email: "super@test.org", password: "Super123!", name: "Super", roleName: "SUPER_ADMIN" });
    await createUser({ email: "finance@test.org", password: "Finance123!", name: "Finance", roleName: "FINANCE_MANAGER" });
    await createUser({ email: "editor@test.org", password: "Editor123!", name: "Editor", roleName: "CONTENT_EDITOR" });
  }

  it("is idempotent when seeded twice", () => {
    seedRbac();
    const count = db.prepare("SELECT COUNT(*) AS c FROM permissions").get() as { c: number };
    expect(count.c).toBe(PERMISSIONS.length);
  });

  it("gives super admins every permission", async () => {
    await makeUsers();
    const user = findUserByEmail("super@test.org");
    expect(user).toBeTruthy();
    const session = toSessionUser(user!);
    expect(session.permissions).toHaveLength(PERMISSIONS.length);
    expect(can(session, "settings.manage")).toBe(true);
  });

  it("denies a finance manager project creation", async () => {
    await makeUsers();
    const session = toSessionUser(findUserByEmail("finance@test.org")!);
    expect(can(session, "projects.create")).toBe(false);
    expect(can(session, "donations.refund")).toBe(true);
  });

  it("denies a content editor publishing rights", async () => {
    await makeUsers();
    const session = toSessionUser(findUserByEmail("editor@test.org")!);
    expect(can(session, "content.create")).toBe(true);
    expect(can(session, "content.publish")).toBe(false);
    expect(can(session, "content.approve")).toBe(false);
  });

  it("authenticates valid credentials and rejects invalid ones", async () => {
    await makeUsers();
    const ok = await authenticate("super@test.org", "Super123!");
    expect(ok?.email).toBe("super@test.org");
    expect(await authenticate("super@test.org", "nope")).toBeNull();
    expect(await authenticate("missing@test.org", "Super123!")).toBeNull();
  });

  it("resolves sessions from the database and honours expiry", async () => {
    await makeUsers();
    const user = findUserByEmail("editor@test.org")!;
    const session = createSession(user.id);
    expect(resolveSession(session.id)?.email).toBe("editor@test.org");

    const stored = db.prepare("SELECT id FROM sessions WHERE user_id = ?").get(user.id) as { id: string };
    expect(stored.id).not.toBe(session.id);
    db.prepare("UPDATE sessions SET expires_at = ? WHERE id = ?").run(new Date(Date.now() - 1000).toISOString(), stored.id);
    expect(resolveSession(session.id)).toBeNull();
  });

  it("stores only a digest of the opaque session token and supports revocation", async () => {
    await makeUsers();
    const user = findUserByEmail("editor@test.org")!;
    const session = createSession(user.id);
    const stored = db.prepare("SELECT id FROM sessions WHERE user_id = ?").get(user.id) as { id: string };
    expect(session.id).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(stored.id).not.toBe(session.id);
    expect(resolveSession(session.id)?.id).toBe(user.id);
    destroySession(session.id);
    expect(resolveSession(session.id)).toBeNull();
  });

  it("stores passwords hashed, never in plain text", async () => {
    const id = await createUser({ email: "hash@test.org", password: "Secret123!", name: "T", roleName: "ADMIN" });
    const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(id) as { password_hash: string };
    expect(row.password_hash).not.toContain("Secret123!");
    expect(row.password_hash.startsWith("$2")).toBe(true);
  });

  it("supports adding a permission to a role without schema changes", () => {
    const role = db.prepare("SELECT id FROM roles WHERE name = 'CONTENT_EDITOR'").get() as { id: string };
    const before = permissionsForRole(role.id).length;
    const perm = db.prepare("SELECT id FROM permissions WHERE key = 'content.publish'").get() as { id: string };
    db.prepare("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)").run(role.id, perm.id);
    expect(permissionsForRole(role.id)).toHaveLength(before + 1);
  });
});
