import { db } from "@/lib/db";
import { can } from "./service";
import type { SessionUser } from "@/lib/types";

export { can };

export function listRolesWithUsers() {
  const roles = db.prepare(`SELECT * FROM roles ORDER BY name`).all() as Array<{
    id: string; name: string; label_en: string; label_ar: string;
  }>;
  const users = db.prepare(`SELECT id, name, email, role_id, active FROM users ORDER BY name`).all() as Array<{
    id: string; name: string; email: string; role_id: string; active: number;
  }>;
  const perms = db
    .prepare(`SELECT rp.role_id, p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id`)
    .all() as Array<{ role_id: string; key: string }>;

  return roles.map((role) => ({
    ...role,
    users: users.filter((u) => u.role_id === role.id),
    permissions: perms.filter((p) => p.role_id === role.id).map((p) => p.key),
  }));
}

export function listAllPermissions() {
  return db.prepare(`SELECT key, label_en, label_ar FROM permissions ORDER BY key`).all() as Array<{
    key: string; label_en: string; label_ar: string;
  }>;
}

/** Permission check helper for Server Components; mirrors guard semantics. */
export function userCan(user: SessionUser | null, permission: Parameters<typeof can>[1]) {
  return can(user, permission);
}
