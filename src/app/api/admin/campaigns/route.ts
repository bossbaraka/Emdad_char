import { AppError, errorResponse } from "@/lib/errors";
import { campaignSchema } from "@/lib/validation";
import { requirePermission } from "@/modules/identity/guard";
import { createCampaign } from "@/modules/campaigns/service";
import { recordAudit } from "@/modules/audit/service";

export async function POST(request: Request) {
  try {
    const user = await requirePermission("campaigns.manage");
    const parsed = campaignSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid campaign", 422);
    const input = parsed.data;

    const id = await createCampaign({
      title_en: input.titleEn,
      title_ar: input.titleAr,
      desc_en: input.descEn,
      desc_ar: input.descAr,
      target: input.target,
      deadline: input.deadline || null,
      status: input.status,
      image_url: input.imageUrl || null,
      project_id: input.projectId || null,
    });

    recordAudit({ userId: user.id, userEmail: user.email, action: "campaign.created", entity: "campaign", entityId: id });
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
