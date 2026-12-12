import { AppError, errorResponse, notFound } from "@/lib/errors";
import { campaignSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { getCampaignById, updateCampaign, deleteCampaign } from "@/modules/campaigns/service";
import { recordAudit } from "@/modules/audit/service";

export async function PATCH(request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("campaigns.manage");
    if (!await getCampaignById(params.id)) throw notFound("Campaign");

    const parsed = campaignSchema.partial().safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid campaign", 422);
    const input = parsed.data;

    const patch: Record<string, unknown> = {};
    if (input.titleEn !== undefined) patch.title_en = input.titleEn;
    if (input.titleAr !== undefined) patch.title_ar = input.titleAr;
    if (input.descEn !== undefined) patch.desc_en = input.descEn;
    if (input.descAr !== undefined) patch.desc_ar = input.descAr;
    if (input.target !== undefined) patch.target = input.target;
    if (input.deadline !== undefined) patch.deadline = input.deadline || null;
    if (input.status !== undefined) patch.status = input.status;
    if (input.projectId !== undefined) patch.project_id = input.projectId || null;
    if (input.imageUrl !== undefined) patch.image_url = input.imageUrl || null;

    await updateCampaign(params.id, patch as any);
    recordAudit({ userId: user.id, userEmail: user.email, action: "campaign.updated", entity: "campaign", entityId: params.id, details: patch });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const user = await requirePermission("campaigns.manage");
    if (!await getCampaignById(params.id)) throw notFound("Campaign");
    const { db } = await import("@/lib/db");
    const linked = db.prepare("SELECT COUNT(*) AS c FROM donations WHERE campaign_id = ?").get(params.id) as { c: number };
    if (linked.c > 0) throw new AppError("CONFLICT", "This campaign has donations and cannot be deleted; archive it instead.", 409);
    await deleteCampaign(params.id);
    recordAudit({ userId: user.id, userEmail: user.email, action: "campaign.deleted", entity: "campaign", entityId: params.id });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
