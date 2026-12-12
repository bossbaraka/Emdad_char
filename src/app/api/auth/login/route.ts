import { createHash } from "node:crypto";
import { AppError, errorResponse } from "@/lib/errors";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { authenticate, createSession, SESSION_COOKIE, SESSION_TTL_MS, toSessionUser } from "@/modules/identity/service";
import { recordAudit } from "@/modules/audit/service";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    // Brute-force protection per IP, independent of the account.
    if (!rateLimit(`login:${ip}`, 8, 60_000).ok) {
      throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a minute.", 429);
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", "Invalid credentials", 422);

    // Also limit by normalized account identifier so forged/changing IP headers
    // cannot remove the per-account bound. Hash the key to avoid retaining email
    // addresses in the limiter's in-memory map.
    const accountKey = createHash("sha256").update(parsed.data.email.trim().toLowerCase()).digest("hex");
    if (!rateLimit(`login-account:${accountKey}`, 10, 15 * 60_000).ok) {
      throw new AppError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
    }

    const user = await authenticate(parsed.data.email, parsed.data.password);
    if (!user) {
      recordAudit({ action: "auth.login.failed", entity: "user", details: { accountKey }, ip });
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    }

    const session = createSession(user.id);
    recordAudit({ action: "auth.login", entity: "user", entityId: user.id, userId: user.id, userEmail: user.email, ip });

    const response = Response.json({ ok: true, user: toSessionUser(user) }, { status: 200 });
    response.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=${session.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}${
        process.env.NODE_ENV === "production" ? "; Secure" : ""
      }`,
    );
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
