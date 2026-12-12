import { createHash, randomBytes } from "node:crypto";
import { db, cuid, nowIso } from "@/lib/db";
import type { SessionUser, UserRow } from "@/lib/types";
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS, ROLES } from "./permissions";
import type { PermissionKey } from "./permissions";
import { hashPassword, verifyPassword } from "./passwords";

export const SESSION_COOKIE = "emdad_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

const userSelect = `
  SELECT u.*, r.name AS role_name, r.label_en AS role_label_en, r.label_ar AS role_label_ar
  FROM users u JOIN roles r ON r.id = u.role_id
`;

export interface UserWithRole extends UserRow {
  role_name: string;
  role_label_en: string;
  role_label_ar: string;
}

export function findUserByEmail(email: string): UserWithRole | undefined {
  return db.prepare(`${userSelect} WHERE lower(u.email) = ?`).get(email.toLowerCase()) as UserWithRole | undefined;
}

export function findUserById(id: string): UserWithRole | undefined {
  return db.prepare(`${userSelect} WHERE u.id = ?`).get(id) as UserWithRole | undefined;
}

export function permissionsForRole(roleId: string): PermissionKey[] {
  const rows = db
    .prepare(
      `SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
    )
    .all(roleId) as { key: PermissionKey }[];
  return rows.map((r) => r.key);
}

export function toSessionUser(user: UserWithRole): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role_name,
    roleLabelEn: user.role_label_en,
    roleLabelAr: user.role_label_ar,
    permissions: permissionsForRole(user.role_id),
  };
}

export function can(user: SessionUser | null | undefined, permission: PermissionKey): boolean {
  return !!user && user.permissions.includes(permission);
}

function sessionDigest(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Issue an opaque, cryptographically random bearer token; persist only its digest. */
export function createSession(userId: string): { id: string; expiresAt: string } {
  const id = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare(`INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
    sessionDigest(id), userId, expiresAt, nowIso(),
  );
  return { id, expiresAt };
}

export function resolveSession(sessionId: string | undefined | null): SessionUser | null {
  if (!sessionId || sessionId.length > 128) return null;
  const digest = sessionDigest(sessionId);
  const row = db
    .prepare(`SELECT s.id, s.user_id, s.expires_at, u.active FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`)
    .get(digest) as { id: string; user_id: string; expires_at: string; active: number } | undefined;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now() || row.active !== 1) {
    db.prepare(`DELETE FROM sessions WHERE id = ?`).run(digest);
    return null;
  }
  const user = findUserById(row.user_id);
  return user && user.active === 1 ? toSessionUser(user) : null;
}

export function destroySession(sessionId: string | undefined | null) {
  if (!sessionId || sessionId.length > 128) return;
  db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionDigest(sessionId));
}

export function purgeExpiredSessions() {
  db.prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(nowIso());
}

export async function authenticate(email: string, password: string): Promise<UserWithRole | null> {
  const user = findUserByEmail(email);
  // Constant-ish work whether or not the account exists, to blunt user enumeration.
  const hash = user?.password_hash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi";
  const ok = await verifyPassword(password, hash);
  if (!user || !ok || user.active !== 1) return null;
  return user;
}

/** Idempotently creates roles, permissions and their default mapping. */
export function seedRbac() {
  const upsertRole = db.prepare(
    `INSERT INTO roles (id, name, label_en, label_ar) VALUES (?, ?, ?, ?)
     ON CONFLICT(name) DO UPDATE SET label_en = excluded.label_en, label_ar = excluded.label_ar`,
  );
  for (const role of ROLES) {
    upsertRole.run(`role_${role.name.toLowerCase()}`, role.name, role.labelEn, role.labelAr);
  }

  const upsertPerm = db.prepare(
    `INSERT INTO permissions (id, key, label_en, label_ar) VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET label_en = excluded.label_en, label_ar = excluded.label_ar`,
  );
  for (const p of PERMISSIONS) {
    upsertPerm.run(`perm_${p.key.replace(".", "_")}`, p.key, p.labelEn, p.labelAr);
  }

  const roleId = db.prepare(`SELECT id FROM roles WHERE name = ?`);
  const permId = db.prepare(`SELECT id FROM permissions WHERE key = ?`);
  const link = db.prepare(
    `INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
  );
  for (const [roleName, keys] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    const r = roleId.get(roleName) as { id: string } | undefined;
    if (!r) continue;
    for (const key of keys) {
      const p = permId.get(key) as { id: string } | undefined;
      if (p) link.run(r.id, p.id);
    }
  }
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  roleName: string;
}): Promise<string> {
  const role = db.prepare(`SELECT id FROM roles WHERE name = ?`).get(input.roleName) as { id: string } | undefined;
  if (!role) throw new Error(`Unknown role ${input.roleName}`);
  const id = cuid("usr_");
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, role_id, active, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
  ).run(id, input.email.toLowerCase(), await hashPassword(input.password), input.name, role.id, nowIso());
  return id;
}

export function upsertUserByEmail(input: { email: string; password: string; name: string; roleName: string }) {
  const existing = findUserByEmail(input.email);
  if (existing) return Promise.resolve(existing.id);
  return createUser(input);
}
