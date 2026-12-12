import { cookies } from "next/headers";
import { destroySession, SESSION_COOKIE, resolveSession } from "@/modules/identity/service";
import { recordAudit } from "@/modules/audit/service";

export async function POST() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = resolveSession(sid);
  if (user) recordAudit({ action: "auth.logout", entity: "user", entityId: user.id, userId: user.id, userEmail: user.email });
  destroySession(sid);

  const response = Response.json({ ok: true });
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return response;
}
