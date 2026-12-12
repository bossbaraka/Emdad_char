import { AppError, errorResponse, notFound } from "@/lib/errors";
import { projectSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { getProjectById, updateProject, deleteProject } from "@/modules/projects/service";
import { recordAudit } from "@/modules/audit/service";

export async function PATCH(request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("projects.update");
    const existing = await getProjectById(params.id);
    if (!existing) throw notFound("Project");

    const body = await request.json().catch(() => null);
    const parsed = projectSchema.partial().safeParse(body);
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid project", 422);
    const input = parsed.data;

    const patch: Record<string, unknown> = {};
    const map: Array<[keyof typeof input, string]> = [
      ["titleEn", "title_en"], ["titleAr", "title_ar"], ["descEn", "desc_en"], ["descAr", "desc_ar"],
      ["location", "location"], ["status", "status"], ["targetBeneficiaries", "target_beneficiaries"],
      ["budget", "budget"], ["spent", "spent"], ["progress", "progress"],
    ];
    for (const [from, to] of map) {
      if (input[from] !== undefined) patch[to] = input[from];
    }
    if (input.sectorId !== undefined) patch.sector_id = input.sectorId || null;
    if (input.programId !== undefined) patch.program_id = input.programId || null;
    if (input.startDate !== undefined) patch.start_date = input.startDate || null;
    if (input.endDate !== undefined) patch.end_date = input.endDate || null;
    if (input.imageUrl !== undefined) patch.image_url = input.imageUrl || null;
    if (input.published !== undefined) {
      if (!can(user, "projects.publish")) throw new AppError("FORBIDDEN", "Missing permission: projects.publish", 403);
      patch.published = input.published ? 1 : 0;
    }

    await updateProject(params.id, patch as any);
    recordAudit({
      userId: user.id, userEmail: user.email, action: "project.updated", entity: "project",
      entityId: params.id, details: patch,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("projects.update");
    if (!await getProjectById(params.id)) throw notFound("Project");
    const donations = (await import("@/lib/db")).db
      .prepare(`SELECT COUNT(*) AS c FROM donations WHERE project_id = ?`)
      .get(params.id) as { c: number };
    if (donations.c > 0) {
      throw new AppError("CONFLICT", "This project has donation records and cannot be deleted; archive it instead.", 409);
    }
    await deleteProject(params.id);
    recordAudit({ userId: user.id, userEmail: user.email, action: "project.deleted", entity: "project", entityId: params.id });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
