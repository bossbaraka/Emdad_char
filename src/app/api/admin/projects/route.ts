import { AppError, errorResponse } from "@/lib/errors";
import { projectSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { createProject } from "@/modules/projects/service";
import { recordAudit } from "@/modules/audit/service";

export async function POST(request: Request) {
  try {
    const user = await requirePermission("projects.create");
    const body = await request.json().catch(() => null);
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid project", 422);
    const input = parsed.data;

    // Publishing is a separately granted capability.
    const published = input.published && can(user, "projects.publish");

    const id = await createProject({
      title_en: input.titleEn,
      title_ar: input.titleAr,
      desc_en: input.descEn,
      desc_ar: input.descAr,
      sector_id: input.sectorId || null,
      program_id: input.programId || null,
      location: input.location,
      start_date: input.startDate || null,
      end_date: input.endDate || null,
      status: input.status,
      target_beneficiaries: input.targetBeneficiaries,
      budget: input.budget,
      spent: input.spent,
      progress: input.progress,
      image_url: input.imageUrl || null,
      published: published ? 1 : 0,
    });

    recordAudit({ userId: user.id, userEmail: user.email, action: "project.created", entity: "project", entityId: id });
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
