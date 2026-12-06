import { errorResponse, notFound } from "@/lib/errors";
import { getDonationById } from "@/modules/donations/service";

/** Polled by the thank-you page to reflect verified provider status, not the redirect. */
export async function GET(_request: Request, { params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  try {
    const donation = getDonationById(params.id);
    if (!donation) throw notFound("Donation");
    return Response.json({
      id: donation.id,
      reference: donation.reference,
      status: donation.status,
      paymentStatus: donation.payment_status,
      amount: donation.amount,
      currency: donation.currency,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
