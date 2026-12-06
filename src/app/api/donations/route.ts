import { AppError, errorResponse } from "@/lib/errors";
import { donationSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { createDonation } from "@/modules/donations/service";
import { createCheckoutSessionForDonation } from "@/modules/payments/service";
import { recordAudit } from "@/modules/audit/service";
import { getProjectById } from "@/modules/projects/service";
import { getCampaignById } from "@/modules/campaigns/service";
import { getAppOrigin } from "@/lib/url";

/** Creates the donation record, then a hosted provider checkout session. */
export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (!rateLimit(`donation:${ip}`, 10, 60_000).ok) {
      throw new AppError("RATE_LIMITED", "Too many requests. Please try again shortly.", 429);
    }

    const body = await request.json().catch(() => null);
    const parsed = donationSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid donation", 422);
    }
    const input = parsed.data;

    const campaign = input.campaignId ? getCampaignById(input.campaignId) : undefined;
    if (input.campaignId && !campaign) throw new AppError("NOT_FOUND", "Campaign not available", 404);
    if (campaign && campaign.status !== "ACTIVE") {
      throw new AppError("CAMPAIGN_CLOSED", "This campaign is no longer accepting donations", 409);
    }

    // A campaign linked to a project is a restricted project gift. Derive the
    // project server-side and reject contradictory client designations.
    const projectId = input.projectId ?? campaign?.project_id ?? null;
    if (input.type === "PROJECT" && !projectId) {
      throw new AppError("VALIDATION_ERROR", "Project selection required", 422);
    }
    if (campaign?.project_id && input.projectId && campaign.project_id !== input.projectId) {
      throw new AppError("VALIDATION_ERROR", "Selected campaign does not match the selected project", 422);
    }
    if (projectId) {
      const project = getProjectById(projectId);
      if (!project || project.published !== 1) throw new AppError("NOT_FOUND", "Project not available", 404);
    }

    const donation = createDonation({
      ...input,
      type: projectId ? "PROJECT" : "GENERAL",
      projectId,
    });
    const origin = getAppOrigin(request);
    const checkout = await createCheckoutSessionForDonation(donation, { origin, locale: input.locale });

    recordAudit({
      action: "donation.created",
      entity: "donation",
      entityId: donation.id,
      details: {
        amount: donation.amount,
        currency: donation.currency,
        type: donation.type,
        mode: checkout.mode,
      },
      ip,
    });

    return Response.json(
      {
        donationId: donation.id,
        reference: donation.reference,
        mode: checkout.mode,
        url: checkout.url ?? null,
        sessionId: checkout.sessionId ?? null,
        message: checkout.message ?? null,
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
