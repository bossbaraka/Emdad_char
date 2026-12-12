import { AppError, errorResponse } from "@/lib/errors";
import { programSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { createProgram } from "@/modules/programs/service";
import { recordAudit } from "@/modules/audit/service";

export async function POST(request: Request) {
  try {
    const user = await requirePermission("programs.manage");
    const parsed = programSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid program", 422);
    const input = parsed.data;

    const id = await createProgram({
      title_en: input.titleEn,
      title_ar: input.titleAr,
      desc_en: input.descEn,
      desc_ar: input.descAr,
      objectives_en: input.objectivesEn,
      objectives_ar: input.objectivesAr,
      sector_id: input.sectorId || null,
      status: input.status,
      published: input.published && can(user, "projects.publish") ? 1 : 0,
    });

    recordAudit({ userId: user.id, userEmail: user.email, action: "program.created", entity: "program", entityId: id });
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
