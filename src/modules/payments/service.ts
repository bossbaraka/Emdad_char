import { db, cuid, nowIso } from "@/lib/db";
import type { DonationRow, PaymentRow } from "@/lib/types";
import { toMajor } from "@/lib/money";
import { recordAudit } from "@/modules/audit/service";
import { attachCheckoutSession, attachPayment } from "@/modules/donations/service";
import { recalcProjectRaised } from "@/modules/projects/service";
import { getStripe, stripeConfigured } from "./stripe";

/** Payment lifecycle. Status only moves forward; stale events never regress it. */
export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  SUCCEEDED: "SUCCEEDED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
} as const;

const STATUS_RANK: Record<string, number> = {
  PENDING: 0,
  FAILED: 1,
  SUCCEEDED: 2,
  PARTIALLY_REFUNDED: 3,
  REFUNDED: 4,
};

export function getPaymentByStripeId(stripeId: string): PaymentRow | undefined {
  return db.prepare(`SELECT * FROM payments WHERE stripe_id = ?`).get(stripeId) as PaymentRow | undefined;
}

export function getPaymentById(id: string): PaymentRow | undefined {
  return db.prepare(`SELECT * FROM payments WHERE id = ?`).get(id) as PaymentRow | undefined;
}

export function upsertPayment(input: {
  stripeId: string;
  amount: number;
  currency: string;
  status: string;
  type?: string;
}): PaymentRow {
  const existing = getPaymentByStripeId(input.stripeId);
  if (existing) {
    if (existing.amount !== input.amount || existing.currency.toUpperCase() !== input.currency.toUpperCase()) {
      throw new Error(`Payment ${input.stripeId} amount/currency does not match the stored payment`);
    }
    if ((STATUS_RANK[input.status] ?? 0) > (STATUS_RANK[existing.status] ?? 0)) {
      db.prepare(`UPDATE payments SET status = ? WHERE id = ?`).run(input.status, existing.id);
      return { ...existing, status: input.status };
    }
    return existing;
  }

  const row: PaymentRow = {
    id: cuid("pay_"),
    stripe_id: input.stripeId,
    amount: input.amount,
    currency: input.currency.toUpperCase(),
    status: input.status,
    type: input.type ?? "PAYMENT_INTENT",
    created_at: nowIso(),
  };
  db.prepare(
    `INSERT INTO payments (id, stripe_id, amount, currency, status, type, created_at)
     VALUES (@id, @stripe_id, @amount, @currency, @status, @type, @created_at)`,
  ).run(row);
  return row;
}

export interface PaymentIntentResult {
  mode: "stripe" | "deferred";
  clientSecret?: string;
  paymentIntentId?: string;
  message?: string;
}

/** Legacy PaymentIntent helper kept for scripts and provider integrations. */
export async function createPaymentIntentForDonation(donation: {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  donorEmail?: string | null;
}): Promise<PaymentIntentResult> {
  if (!stripeConfigured()) {
    return {
      mode: "deferred",
      message: "Payment provider not configured in this environment; donation recorded as pending.",
    };
  }

  const stripe = getStripe();
  const intent = await stripe.paymentIntents.create(
    {
      amount: donation.amount,
      currency: donation.currency.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      receipt_email: donation.donorEmail ?? undefined,
      description: `Donation ${donation.reference}`,
      metadata: { donationId: donation.id, reference: donation.reference },
    },
    { idempotencyKey: `donation-${donation.id}` },
  );

  const payment = upsertPayment({
    stripeId: intent.id,
    amount: intent.amount,
    currency: intent.currency,
    status: PAYMENT_STATUS.PENDING,
  });
  attachPayment(donation.id, payment.id);

  return { mode: "stripe", clientSecret: intent.client_secret ?? undefined, paymentIntentId: intent.id };
}

export interface CheckoutResult {
  mode: "stripe" | "deferred";
  url?: string;
  sessionId?: string;
  message?: string;
}

/** Creates a hosted Stripe Checkout session; card data never touches this app. */
export async function createCheckoutSessionForDonation(
  donation: DonationRow,
  options: { origin: string; locale: "ar" | "en" },
): Promise<CheckoutResult> {
  if (!stripeConfigured()) {
    return {
      mode: "deferred",
      message: "Payment provider not configured in this environment; donation recorded as pending.",
    };
  }

  const stripe = getStripe();
  const reference = encodeURIComponent(donation.reference);
  const donationId = encodeURIComponent(donation.id);
  const projectQuery = donation.project_id ? `&project=${encodeURIComponent(donation.project_id)}` : "";
  const campaignQuery = donation.campaign_id ? `&campaign=${encodeURIComponent(donation.campaign_id)}` : "";

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      submit_type: "donate",
      client_reference_id: donation.id,
      customer_email: donation.donor_email ?? undefined,
      metadata: { donationId: donation.id, reference: donation.reference },
      payment_intent_data: {
        metadata: { donationId: donation.id, reference: donation.reference },
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: donation.currency.toLowerCase(),
            unit_amount: donation.amount,
            product_data: {
              name: `Donation ${donation.reference}`,
              description: "Emdad Al-Khair Foundation",
            },
          },
        },
      ],
      success_url: `${options.origin}/${options.locale}/donate/thank-you?session_id={CHECKOUT_SESSION_ID}&ref=${reference}&id=${donationId}`,
      cancel_url: `${options.origin}/${options.locale}/donate?canceled=1${projectQuery}${campaignQuery}`,
    },
    { idempotencyKey: `donation-checkout-${donation.id}` },
  );

  attachCheckoutSession(donation.id, session.id);

  const intentId =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (intentId) {
    const payment = upsertPayment({
      stripeId: intentId,
      amount: session.amount_total ?? donation.amount,
      currency: session.currency ?? donation.currency,
      status: PAYMENT_STATUS.PENDING,
    });
    attachPayment(donation.id, payment.id);
  }

  return { mode: "stripe", url: session.url ?? undefined, sessionId: session.id };
}

/** Verifies provider amount/currency against the immutable donation record. */
export function verifyPaymentMatchesDonation(stripeId: string, amount: number, currency: string) {
  const payment = getPaymentByStripeId(stripeId);
  const donation = payment
    ? (db.prepare(`SELECT * FROM donations WHERE payment_id = ?`).get(payment.id) as DonationRow | undefined)
    : undefined;
  if (donation) {
    return donation.amount === amount && donation.currency.toUpperCase() === currency.toUpperCase();
  }
  return payment
    ? payment.amount === amount && payment.currency.toUpperCase() === currency.toUpperCase()
    : true;
}

export interface ApplyPaymentResult {
  updated: boolean;
  donationId?: string;
  reason?: string;
}

function donationForPaymentIntent(paymentIntentId: string, metadata?: Record<string, string | undefined>) {
  if (metadata?.donationId) {
    const byId = db.prepare(`SELECT * FROM donations WHERE id = ?`).get(metadata.donationId) as DonationRow | undefined;
    if (byId) return byId;
  }
  const payment = getPaymentByStripeId(paymentIntentId);
  if (!payment) return undefined;
  return db.prepare(`SELECT * FROM donations WHERE payment_id = ?`).get(payment.id) as DonationRow | undefined;
}

function matchesDonation(donation: DonationRow, amount: number, currency: string) {
  return donation.amount === amount && donation.currency.toUpperCase() === currency.toUpperCase();
}

/** Marks a donation as paid only after amount, currency and state checks. */
export function applyPaymentSucceeded(input: {
  paymentIntentId: string;
  amount: number;
  currency: string;
  metadata?: Record<string, string | undefined>;
}): ApplyPaymentResult {
  return db.transaction(() => {
    const donation = donationForPaymentIntent(input.paymentIntentId, input.metadata);
    if (!donation) return { updated: false, reason: "donation-not-found" };
    if (!matchesDonation(donation, input.amount, input.currency)) {
      recordAudit({
        action: "donation.payment_mismatch",
        entity: "donation",
        entityId: donation.id,
        details: {
          paymentIntentId: input.paymentIntentId,
          expected: { amount: donation.amount, currency: donation.currency },
          received: { amount: input.amount, currency: input.currency },
        },
      });
      return { updated: false, donationId: donation.id, reason: "amount-currency-mismatch" };
    }
    if (donation.status === "SUCCEEDED") {
      return { updated: false, donationId: donation.id, reason: "already-succeeded" };
    }
    if (["REFUNDED", "PARTIALLY_REFUNDED"].includes(donation.status)) {
      return { updated: false, donationId: donation.id, reason: "stale-success-after-refund" };
    }
    if (donation.payment_id) {
      const linked = getPaymentById(donation.payment_id);
      if (linked && linked.stripe_id !== input.paymentIntentId) {
        return { updated: false, donationId: donation.id, reason: "different-payment-linked" };
      }
    }

    const payment = upsertPayment({
      stripeId: input.paymentIntentId,
      amount: input.amount,
      currency: input.currency,
      status: PAYMENT_STATUS.SUCCEEDED,
    });
    db.prepare(
      `UPDATE donations SET status = 'SUCCEEDED', payment_id = ?, updated_at = ? WHERE id = ?`,
    ).run(payment.id, nowIso(), donation.id);

    if (donation.project_id) recalcProjectRaised(donation.project_id);
    recordAudit({
      action: "donation.succeeded",
      entity: "donation",
      entityId: donation.id,
      details: { paymentIntentId: input.paymentIntentId, amount: input.amount, currency: input.currency },
    });
    return { updated: true, donationId: donation.id };
  })();
}

export function applyPaymentFailed(input: {
  paymentIntentId: string;
  amount: number;
  currency: string;
  metadata?: Record<string, string | undefined>;
}): ApplyPaymentResult {
  return db.transaction(() => {
    const donation = donationForPaymentIntent(input.paymentIntentId, input.metadata);
    const payment = upsertPayment({
      stripeId: input.paymentIntentId,
      amount: input.amount,
      currency: input.currency,
      status: PAYMENT_STATUS.FAILED,
    });
    if (!donation) return { updated: false, reason: "donation-not-found" };
    if (!matchesDonation(donation, input.amount, input.currency)) {
      return { updated: false, donationId: donation.id, reason: "amount-currency-mismatch" };
    }
    if (["SUCCEEDED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(donation.status)) {
      return { updated: false, donationId: donation.id, reason: "stale-failure" };
    }

    db.prepare(`UPDATE donations SET status = 'FAILED', payment_id = ?, updated_at = ? WHERE id = ?`)
      .run(payment.id, nowIso(), donation.id);
    recordAudit({ action: "donation.failed", entity: "donation", entityId: donation.id });
    return { updated: true, donationId: donation.id };
  })();
}

export function applyPaymentRefunded(input: {
  paymentIntentId: string;
  amount: number;
  currency: string;
  full?: boolean;
  stripeEventId?: string;
}): ApplyPaymentResult {
  return db.transaction(() => {
    const payment = getPaymentByStripeId(input.paymentIntentId);
    if (!payment) return { updated: false, reason: "payment-not-found" };
    if (payment.currency.toUpperCase() !== input.currency.toUpperCase()) {
      return { updated: false, reason: "currency-mismatch" };
    }

    const donations = db.prepare(`SELECT * FROM donations WHERE payment_id = ?`).all(payment.id) as DonationRow[];
    if (donations.length !== 1) return { updated: false, reason: "donation-not-found" };
    const donation = donations[0];
    if (!["SUCCEEDED", "PARTIALLY_REFUNDED"].includes(donation.status)) {
      return { updated: false, donationId: donation.id, reason: "not-refundable" };
    }
    if (input.amount < donation.refunded_amount) {
      return { updated: false, donationId: donation.id, reason: "stale-refund" };
    }
    if (input.amount > donation.amount) {
      return { updated: false, donationId: donation.id, reason: "refund-exceeds-donation" };
    }

    const previousRefund = donation.refunded_amount;
    const cumulativeRefund = input.amount;
    const delta = cumulativeRefund - previousRefund;
    const full = cumulativeRefund >= donation.amount;
    const status = full ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;

    db.prepare(`UPDATE payments SET status = ? WHERE id = ?`).run(status, payment.id);
    db.prepare(`UPDATE donations SET status = ?, refunded_amount = ?, updated_at = ? WHERE id = ?`)
      .run(status, cumulativeRefund, nowIso(), donation.id);

    if (delta > 0 && input.stripeEventId) {
      db.prepare(
        `INSERT INTO refunds (id, donation_id, payment_id, stripe_event_id, amount, currency, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(cuid("ref_"), donation.id, payment.id, input.stripeEventId, delta, donation.currency, nowIso());
    }

    if (donation.project_id) recalcProjectRaised(donation.project_id);
    recordAudit({
      action: "donation.refunded",
      entity: "donation",
      entityId: donation.id,
      details: { cumulativeRefund, delta, full },
    });
    return { updated: true, donationId: donation.id };
  })();
}

export function formatAmountForLog(amount: number, currency: string) {
  return `${toMajor(amount)} ${currency}`;
}
