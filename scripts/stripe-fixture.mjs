/**
 * Generates a signed Stripe webhook payload for local testing of the
 * idempotent webhook handler. Usage:
 *   node scripts/stripe-fixture.mjs payment_intent.succeeded pi_test_123 15000 usd don_xxx
 */
import crypto from "node:crypto";

const [type = "payment_intent.succeeded", intentId = "pi_test_1", amount = "15000", currency = "usd", donationId = ""] =
  process.argv.slice(2);

const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_dev_test_secret";
const event = {
  id: `evt_${crypto.randomUUID().replace(/-/g, "")}`,
  object: "event",
  type,
  data: {
    object: {
      id: intentId,
      object: "payment_intent",
      amount: Number(amount),
      amount_received: Number(amount),
      currency,
      metadata: donationId ? { donationId } : {},
    },
  },
};

const payload = JSON.stringify(event);
const timestamp = Math.floor(Date.now() / 1000);
const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");

console.log(payload);
console.error(`SIG_HEADER=t=${timestamp},v1=${signature}`);
