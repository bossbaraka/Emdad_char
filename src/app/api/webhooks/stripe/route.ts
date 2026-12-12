import { verifyWebhookSignature } from "@/modules/payments/signature";
import { claimWebhookEvent, markWebhookProcessed } from "@/modules/payments/webhook";
import { applyPaymentFailed, applyPaymentRefunded, applyPaymentSucceeded } from "@/modules/payments/service";
import { deliverDonationReceipt } from "@/modules/donations/receipts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StripeEventShape {
  id: string;
  type: string;
  data: { object: Record<string, any> };
}

function isStripeEvent(value: unknown): value is StripeEventShape {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, any>;
  return (
    typeof event.id === "string" &&
    event.id.length > 0 &&
    typeof event.type === "string" &&
    event.type.length > 0 &&
    !!event.data &&
    typeof event.data === "object" &&
    !!event.data.object &&
    typeof event.data.object === "object"
  );
}

const MAX_WEBHOOK_BYTES = 1_000_000;

async function readBodyWithinLimit(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_WEBHOOK_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(body);
}

/** The only path that confirms money in local records. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[stripe] STRIPE_WEBHOOK_SECRET not configured; refusing event");
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_WEBHOOK_BYTES) {
    return Response.json({ error: "Payload too large" }, { status: 413 });
  }

  let rawBody: string;
  try {
    const body = await readBodyWithinLimit(request);
    if (body === null) return Response.json({ error: "Payload too large" }, { status: 413 });
    rawBody = body;
  } catch {
    return Response.json({ error: "Malformed payload" }, { status: 400 });
  }
  const verification = verifyWebhookSignature(rawBody, request.headers.get("stripe-signature"), secret);
  if (!verification.valid) {
    console.warn("[stripe] rejected webhook:", verification.reason);
    return Response.json({ error: "Invalid signature", reason: verification.reason }, { status: 400 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Malformed payload" }, { status: 400 });
  }
  if (!isStripeEvent(parsed)) return Response.json({ error: "Malformed event" }, { status: 400 });
  const event = parsed;

  const claim = claimWebhookEvent(event.id, event.type, rawBody);
  if (!claim.claimed) {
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
        // Receipts are best-effort and tracked separately from payment state:
        // a failure is recorded for follow-up, never rolled back into the money.
        if (result.donationId) await deliverDonationReceipt(result.donationId);
        break;
      }
      case "payment_intent.payment_failed": {
        const intent = event.data.object;
        applyPaymentFailed({
          paymentIntentId: intent.id,
          amount: intent.amount,
          currency: intent.currency,
          metadata: intent.metadata ?? {},
        });
        break;
      }
      case "checkout.session.completed": {
        const session = event.data.object;
        const intentId =
          typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        if (session.payment_status === "paid" && intentId) {
          const result = applyPaymentSucceeded({
            paymentIntentId: intentId,
            amount: session.amount_total,
            currency: session.currency,
            metadata: session.metadata ?? {},
          });
          // Also acts as the retry path when the earlier payment_intent event
          // confirmed the money but the receipt could not be delivered.
          if (result.donationId) await deliverDonationReceipt(result.donationId);
        }
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session = event.data.object;
        const intentId =
          typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        if (intentId) {
          applyPaymentFailed({
            paymentIntentId: intentId,
            amount: session.amount_total,
            currency: session.currency,
            metadata: session.metadata ?? {},
          });
        }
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
            stripeEventId: event.id,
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
    console.error("[stripe] webhook processing error", error);
    return Response.json({ error: "Processing error" }, { status: 500 });
  }
}
