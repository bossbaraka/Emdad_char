import { cookies } from "next/headers";
import type { SessionUser } from "@/lib/types";
import { forbidden, unauthorized } from "@/lib/errors";
import { resolveSession, SESSION_COOKIE, can } from "./service";
import type { PermissionKey } from "./permissions";

/** Reads the caller from the signed session cookie. Never trusts client-supplied roles. */
export async function currentUser(): Promise<SessionUser | null> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  return resolveSession(sid);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw unauthorized();
  return user;
}

export async function requirePermission(permission: PermissionKey): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user, permission)) throw forbidden(`Missing permission: ${permission}`);
  return user;
}
