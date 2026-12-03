import { AppError, errorResponse } from "@/lib/errors";
import { donationSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { createDonation } from "@/modules/donations/service";
import { createPaymentIntentForDonation } from "@/modules/payments/service";
import { recordAudit } from "@/modules/audit/service";
import { getProjectById } from "@/modules/projects/service";
import { getCampaignById } from "@/modules/campaigns/service";

/**
 * Creates the donation record, then asks the payment provider for an intent.
 * The amount and destination are validated against our own records — the
 * client's numbers are only ever a request, never a fact.
 */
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

    if (input.type === "PROJECT" && input.projectId) {
      const project = getProjectById(input.projectId);
      if (!project || project.published !== 1) throw new AppError("NOT_FOUND", "Project not available", 404);
    }
    if (input.campaignId) {
      const campaign = getCampaignById(input.campaignId);
      if (!campaign) throw new AppError("NOT_FOUND", "Campaign not available", 404);
      if (campaign.status !== "ACTIVE") throw new AppError("CAMPAIGN_CLOSED", "This campaign is no longer accepting donations", 409);
    }

    const donation = createDonation(input);
    const intent = await createPaymentIntentForDonation({
      id: donation.id,
      reference: donation.reference,
      amount: donation.amount,
      currency: donation.currency,
      donorEmail: donation.donor_email,
    });

    recordAudit({
      action: "donation.created",
      entity: "donation",
      entityId: donation.id,
      details: { amount: donation.amount, currency: donation.currency, type: donation.type, mode: intent.mode },
      ip,
    });

    return Response.json(
      {
        donationId: donation.id,
        reference: donation.reference,
        mode: intent.mode,
        clientSecret: intent.clientSecret ?? null,
        message: intent.message ?? null,
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
