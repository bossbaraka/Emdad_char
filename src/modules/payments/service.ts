import { db, cuid, nowIso } from "@/lib/db";
import type { PaymentRow } from "@/lib/types";
import { toMajor } from "@/lib/money";
import { recordAudit } from "@/modules/audit/service";
import { getStripe, stripeConfigured } from "./stripe";

/**
 * Payment lifecycle. A Payment is the financial transaction; a Donation is the
 * donor's intent/contribution record. They are linked, never merged:
 * one donation maps to at most one payment, and a payment's status is the
 * single source of truth for whether money actually moved.
 */
export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  SUCCEEDED: "SUCCEEDED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
} as const;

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
    // Status only ever moves forward through the lifecycle; never regress on a stale event.
    const terminal = [PAYMENT_STATUS.SUCCEEDED, PAYMENT_STATUS.REFUNDED, PAYMENT_STATUS.PARTIALLY_REFUNDED];
    const shouldUpdate = existing.status === input.status || !terminal.includes(existing.status as any);
    if (shouldUpdate && existing.status !== input.status) {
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

/** Creates a Stripe PaymentIntent server-side. Amount is taken from our own record. */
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

  upsertPayment({
    stripeId: intent.id,
    amount: intent.amount,
    currency: intent.currency,
    status: PAYMENT_STATUS.PENDING,
  });

  return { mode: "stripe", clientSecret: intent.client_secret ?? undefined, paymentIntentId: intent.id };
}

/** Verifies the provider-side amount/currency against our expectation before confirming. */
export function verifyPaymentMatchesDonation(stripeId: string, amount: number, currency: string) {
  const payment = getPaymentByStripeId(stripeId);
  if (payment) {
    return payment.amount === amount && payment.currency.toUpperCase() === currency.toUpperCase();
  }
  return true;
}

export interface ApplyPaymentResult {
  updated: boolean;
  donationId?: string;
  reason?: string;
}

function donationForPaymentIntent(paymentIntentId: string, metadata?: Record<string, string | undefined>) {
  if (metadata?.donationId) {
    const byId = db.prepare(`SELECT * FROM donations WHERE id = ?`).get(metadata.donationId) as
      | { id: string; payment_id: string | null; status: string; project_id: string | null; campaign_id: string | null }
      | undefined;
    if (byId) return byId;
  }
  const payment = getPaymentByStripeId(paymentIntentId);
  if (!payment) return undefined;
  return db.prepare(`SELECT * FROM donations WHERE payment_id = ?`).get(payment.id) as
    | { id: string; payment_id: string | null; status: string; project_id: string | null; campaign_id: string | null }
    | undefined;
}

/** Marks a donation as paid. Called only from a verified provider event. */
export function applyPaymentSucceeded(input: {
  paymentIntentId: string;
  amount: number;
  currency: string;
  metadata?: Record<string, string | undefined>;
}): ApplyPaymentResult {
  const donation = donationForPaymentIntent(input.paymentIntentId, input.metadata);
  if (!donation) return { updated: false, reason: "donation-not-found" };

  const payment = upsertPayment({
    stripeId: input.paymentIntentId,
    amount: input.amount,
    currency: input.currency,
    status: PAYMENT_STATUS.SUCCEEDED,
  });

  if (donation.status === "SUCCEEDED") {
    return { updated: false, donationId: donation.id, reason: "already-succeeded" };
  }

  db.prepare(
    `UPDATE donations SET status = 'SUCCEEDED', payment_id = ?, updated_at = ? WHERE id = ?`,
  ).run(payment.id, nowIso(), donation.id);

  if (donation.project_id) {
    const total = db
      .prepare(`SELECT COALESCE(SUM(amount),0) AS total FROM donations WHERE project_id = ? AND status = 'SUCCEEDED'`)
      .get(donation.project_id) as { total: number };
    db.prepare(`UPDATE projects SET raised = ? WHERE id = ?`).run(total.total, donation.project_id);
  }

  recordAudit({
    action: "donation.succeeded",
    entity: "donation",
    entityId: donation.id,
    details: { paymentIntentId: input.paymentIntentId, amount: input.amount, currency: input.currency },
  });

  return { updated: true, donationId: donation.id };
}

export function applyPaymentFailed(input: { paymentIntentId: string; amount: number; currency: string }) {
  const payment = upsertPayment({
    stripeId: input.paymentIntentId,
    amount: input.amount,
    currency: input.currency,
    status: PAYMENT_STATUS.FAILED,
  });
  const donation = db.prepare(`SELECT id FROM donations WHERE payment_id = ?`).get(payment.id) as
    | { id: string }
    | undefined;
  if (!donation) return { updated: false };
  db.prepare(`UPDATE donations SET status = 'FAILED', updated_at = ? WHERE id = ?`).run(nowIso(), donation.id);
  recordAudit({ action: "donation.failed", entity: "donation", entityId: donation.id });
  return { updated: true, donationId: donation.id };
}

export function applyPaymentRefunded(input: { paymentIntentId: string; amount: number; currency: string; full: boolean }) {
  const payment = getPaymentByStripeId(input.paymentIntentId);
  if (!payment) return { updated: false };
  const status = input.full ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;
  db.prepare(`UPDATE payments SET status = ? WHERE id = ?`).run(status, payment.id);

  const donations = db.prepare(`SELECT id, project_id FROM donations WHERE payment_id = ?`).all(payment.id) as Array<{
    id: string; project_id: string | null;
  }>;

  for (const donation of donations) {
    db.prepare(`UPDATE donations SET status = ?, updated_at = ? WHERE id = ?`).run(
      input.full ? "REFUNDED" : "PARTIALLY_REFUNDED",
      nowIso(),
      donation.id,
    );
    if (donation.project_id) {
      const total = db
        .prepare(`SELECT COALESCE(SUM(amount),0) AS total FROM donations WHERE project_id = ? AND status = 'SUCCEEDED'`)
        .get(donation.project_id) as { total: number };
      db.prepare(`UPDATE projects SET raised = ? WHERE id = ?`).run(total.total, donation.project_id);
    }
    recordAudit({ action: "donation.refunded", entity: "donation", entityId: donation.id, details: { full: input.full } });
  }
  return { updated: donations.length > 0 };
}

export function formatAmountForLog(amount: number, currency: string) {
  return `${toMajor(amount)} ${currency}`;
}
