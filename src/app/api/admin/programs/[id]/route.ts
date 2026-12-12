import { AppError, errorResponse, notFound } from "@/lib/errors";
import { programSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { getProgramById, updateProgram, deleteProgram } from "@/modules/programs/service";
import { recordAudit } from "@/modules/audit/service";

export async function PATCH(request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("programs.manage");
    if (!await getProgramById(params.id)) throw notFound("Program");

    const parsed = programSchema.partial().safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid program", 422);
    const input = parsed.data;

    const patch: Record<string, unknown> = {};
    if (input.titleEn !== undefined) patch.title_en = input.titleEn;
    if (input.titleAr !== undefined) patch.title_ar = input.titleAr;
    if (input.descEn !== undefined) patch.desc_en = input.descEn;
    if (input.descAr !== undefined) patch.desc_ar = input.descAr;
    if (input.objectivesEn !== undefined) patch.objectives_en = input.objectivesEn;
    if (input.objectivesAr !== undefined) patch.objectives_ar = input.objectivesAr;
    if (input.sectorId !== undefined) patch.sector_id = input.sectorId || null;
    if (input.status !== undefined) patch.status = input.status;
    if (input.published !== undefined) {
      if (!can(user, "projects.publish")) throw new AppError("FORBIDDEN", "Missing permission: projects.publish", 403);
      patch.published = input.published ? 1 : 0;
    }

    await updateProgram(params.id, patch as any);
    recordAudit({ userId: user.id, userEmail: user.email, action: "program.updated", entity: "program", entityId: params.id, details: patch });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("programs.manage");
    if (!await getProgramById(params.id)) throw notFound("Program");
    await deleteProgram(params.id);
    recordAudit({ userId: user.id, userEmail: user.email, action: "program.deleted", entity: "program", entityId: params.id });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
