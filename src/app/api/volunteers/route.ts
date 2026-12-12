import { AppError, errorResponse } from "@/lib/errors";
import { volunteerSchema } from "@/lib/validation";
import { createVolunteer } from "@/modules/volunteers/service";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (!rateLimit(`volunteer:${ip}`, 5, 60_000).ok) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please try again shortly.", 429);
    }
    const body = await request.json().catch(() => null);
    const parsed = volunteerSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }
    const id = await createVolunteer(parsed.data);
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
