import { contactSchema } from "@/lib/validation";
import { errorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors";
import { createInquiry } from "@/modules/inquiries/service";
import { internalInquiryNotice } from "@/modules/notifications/service";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const limit = rateLimit(`inquiry:${ip}`, 5, 60_000);
    if (!limit.ok) throw new AppError("RATE_LIMITED", "Too many requests. Please try again shortly.", 429);

    const body = await request.json().catch(() => null);
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }
    const id = await createInquiry(parsed.data);
    void internalInquiryNotice(parsed.data.subject, parsed.data.email);
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
