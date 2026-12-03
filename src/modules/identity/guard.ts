import { cookies } from "next/headers";
import type { SessionUser } from "@/lib/types";
import { forbidden, unauthorized } from "@/lib/errors";
import { resolveSession, SESSION_COOKIE, can } from "./service";
import type { PermissionKey } from "./permissions";

/** Reads the caller from the signed session cookie. Never trusts client-supplied roles. */
export function currentUser(): SessionUser | null {
  const sid = cookies().get(SESSION_COOKIE)?.value;
  return resolveSession(sid);
}

export function requireUser(): SessionUser {
  const user = currentUser();
  if (!user) throw unauthorized();
  return user;
}

export function requirePermission(permission: PermissionKey): SessionUser {
  const user = requireUser();
  if (!can(user, permission)) throw forbidden(`Missing permission: ${permission}`);
  return user;
}
