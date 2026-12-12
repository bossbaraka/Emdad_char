import { z } from "zod";
import { AppError, errorResponse, notFound } from "@/lib/errors";
import { requirePermission } from "@/modules/identity/guard";
import { getProjectById, verifyProjectSpend } from "@/modules/projects/service";
import { recordAudit } from "@/modules/audit/service";

const schema = z.object({ spent: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER) });

export async function PATCH(request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("projects.verify_spend");
    if (!await getProjectById(params.id)) throw notFound("Project");
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", "A valid non-negative amount is required", 422);

    await verifyProjectSpend(params.id, parsed.data.spent);
    recordAudit({
      userId: user.id,
      userEmail: user.email,
      action: "project.spend.verified",
      entity: "project",
      entityId: params.id,
      details: { amount: parsed.data.spent, currency: "USD" },
    });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
