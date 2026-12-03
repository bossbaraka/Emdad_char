import { verifyWebhookSignature } from "@/modules/payments/signature";
import { claimWebhookEvent, markWebhookProcessed } from "@/modules/payments/webhook";
import { applyPaymentFailed, applyPaymentRefunded, applyPaymentSucceeded } from "@/modules/payments/service";
import { getDonationById } from "@/modules/donations/service";
import { donationReceipt } from "@/modules/notifications/service";
import { formatMoney } from "@/lib/money";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StripeEventShape {
  id: string;
  type: string;
  data: { object: Record<string, any> };
}

/**
 * The only path that can move money in our records.
 *
 * Order of operations is deliberate:
 *  1. verify the signature over the raw body (before parsing anything)
 *  2. claim the event ID against a UNIQUE constraint (duplicate deliveries are no-ops)
 *  3. re-read amounts from the provider payload, never from the browser
 *  4. mark processed, or leave unprocessed so the provider retries
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[stripe] STRIPE_WEBHOOK_SECRET not configured; refusing event");
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const verification = verifyWebhookSignature(rawBody, request.headers.get("stripe-signature"), secret);
  if (!verification.valid) {
    console.warn("[stripe] rejected webhook:", verification.reason);
    return Response.json({ error: "Invalid signature", reason: verification.reason }, { status: 400 });
  }

  let event: StripeEventShape;
  try {
    event = JSON.parse(rawBody) as StripeEventShape;
  } catch {
    return Response.json({ error: "Malformed payload" }, { status: 400 });
  }

  const claim = claimWebhookEvent(event.id, event.type, rawBody);
  if (!claim.claimed) {
    // Already processed (or in progress). Acknowledge so the provider stops retrying.
    return Response.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const intent = event.data.object;
        const result = applyPaymentSucceeded({
          paymentIntentId: intent.id,
          amount: intent.amount_received ?? intent.amount,
          currency: intent.currency,
          metadata: intent.metadata ?? {},
        });
        if (result.updated && result.donationId) {
          const donation = getDonationById(result.donationId);
          if (donation?.donor_email) {
            await donationReceipt(
              donation.donor_email,
              donation.reference,
              formatMoney(donation.amount, donation.currency, "en"),
            );
          }
        }
        break;
      }
      case "payment_intent.payment_failed": {
        const intent = event.data.object;
        applyPaymentFailed({
          paymentIntentId: intent.id,
          amount: intent.amount,
          currency: intent.currency,
        });
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object;
        const intentId =
          typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (intentId) {
          applyPaymentRefunded({
            paymentIntentId: intentId,
            amount: charge.amount_refunded,
            currency: charge.currency,
            full: charge.refunded === true,
          });
        }
        break;
      }
      default:
        break;
    }

    markWebhookProcessed(event.id);
    return Response.json({ received: true });
  } catch (error) {
    // Deliberately leave the event unprocessed so the provider retries it.
    console.error("[stripe] webhook processing error", error);
    return Response.json({ error: "Processing error" }, { status: 500 });
  }
}
