import { db, cuid, nowIso } from "@/lib/db";
import type { DonationRow } from "@/lib/types";
import type { DonationInput } from "@/lib/validation";

export interface DonationWithMeta extends DonationRow {
  project_title_en: string | null;
  project_title_ar: string | null;
  campaign_title_en: string | null;
  campaign_title_ar: string | null;
  payment_status: string | null;
}

const base = `
  SELECT d.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar,
    c.title_en AS campaign_title_en, c.title_ar AS campaign_title_ar,
    pay.status AS payment_status
  FROM donations d
  LEFT JOIN projects p ON p.id = d.project_id
  LEFT JOIN campaigns c ON c.id = d.campaign_id
  LEFT JOIN payments pay ON pay.id = d.payment_id
`;

function reference(): string {
  return `DN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function findOrCreateDonor(email: string, name?: string | null): string {
  const existing = db.prepare(`SELECT id FROM donors WHERE email = ?`).get(email.toLowerCase()) as { id: string } | undefined;
  if (existing) return existing.id;
  const id = cuid("dnr_");
  db.prepare(`INSERT INTO donors (id, name, email, created_at) VALUES (?, ?, ?, ?)`).run(
    id, name?.trim() || "Supporter", email.toLowerCase(), nowIso(),
  );
  return id;
}

/**
 * Records donor intent. Status starts PENDING — it is only ever promoted to
 * SUCCEEDED by a verified payment-provider event, never by the browser redirect.
 */
export function createDonation(input: DonationInput): DonationRow {
  if (input.idempotencyKey) {
    const existing = db
      .prepare("SELECT * FROM donations WHERE idempotency_key = ?")
      .get(input.idempotencyKey) as DonationRow | undefined;
    if (existing) return existing;
  }

  const id = cuid("don_");
  const anonymous = input.anonymous === true;
  const donorId = !anonymous && input.donorEmail ? findOrCreateDonor(input.donorEmail, input.donorName) : null;
  const type = input.type === "PROJECT" ? "PROJECT" : "GENERAL";

  const row: DonationRow = {
    id,
    amount: input.amount,
    currency: input.currency,
    type,
    status: "PENDING",
    donor_id: donorId,
    donor_name: anonymous ? null : input.donorName?.trim() || null,
    donor_email: anonymous ? null : input.donorEmail ?? null,
    project_id: type === "PROJECT" ? input.projectId ?? null : null,
    campaign_id: input.campaignId ?? null,
    payment_id: null,
    checkout_session_id: null,
    idempotency_key: input.idempotencyKey ?? null,
    refunded_amount: 0,
    receipt_sent: 0,
    receipt_attempted_at: null,
    receipt_sent_at: null,
    reference: reference(),
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  db.prepare(
    `INSERT INTO donations (id, amount, currency, type, status, donor_id, donor_name, donor_email,
      project_id, campaign_id, payment_id, checkout_session_id, idempotency_key, refunded_amount,
      receipt_sent, receipt_attempted_at, receipt_sent_at, reference, created_at, updated_at)
     VALUES (@id, @amount, @currency, @type, @status, @donor_id, @donor_name, @donor_email,
      @project_id, @campaign_id, @payment_id, @checkout_session_id, @idempotency_key, @refunded_amount,
      @receipt_sent, @receipt_attempted_at, @receipt_sent_at, @reference, @created_at, @updated_at)`,
  ).run(row);

  return row;
}

export function attachPayment(donationId: string, paymentId: string) {
  db.prepare(`UPDATE donations SET payment_id = ?, updated_at = ? WHERE id = ?`).run(paymentId, nowIso(), donationId);
}

export function attachCheckoutSession(donationId: string, checkoutSessionId: string) {
  db.prepare("UPDATE donations SET checkout_session_id = ?, updated_at = ? WHERE id = ?")
    .run(checkoutSessionId, nowIso(), donationId);
}

export function getDonationById(id: string): DonationWithMeta | undefined {
  return db.prepare(`${base} WHERE d.id = ?`).get(id) as DonationWithMeta | undefined;
}

export function getDonationByReference(ref: string) {
  return db.prepare(`SELECT id, reference FROM donations WHERE reference = ?`).get(ref) as
    | { id: string; reference: string }
    | undefined;
}

export function listDonations(limit = 100): DonationWithMeta[] {
  return db.prepare(`${base} ORDER BY d.created_at DESC LIMIT ?`).all(limit) as DonationWithMeta[];
}

export function donationStats() {
  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN amount - refunded_amount ELSE 0 END), 0) AS succeeded,
         COALESCE(SUM(CASE WHEN status = 'PENDING' THEN amount ELSE 0 END), 0) AS pending,
         COALESCE(SUM(refunded_amount), 0) AS refunded,
         COUNT(CASE WHEN status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN 1 END) AS count_succeeded,
         COUNT(CASE WHEN status = 'PENDING' THEN 1 END) AS count_pending
       FROM donations`,
    )
    .get() as { succeeded: number; pending: number; refunded: number; count_succeeded: number; count_pending: number };
  return totals;
}

export function refundDonation(donationId: string) {
  // Refunds are executed against the payment provider; the local status only
  // changes once the provider confirms, in the webhook handler.
  const donation = getDonationById(donationId);
  if (!donation) return { ok: false as const, reason: "not-found" };
  if (!["SUCCEEDED", "PARTIALLY_REFUNDED"].includes(donation.status)) {
    return { ok: false as const, reason: "not-refundable" };
  }
  if (!donation.payment_id) return { ok: false as const, reason: "no-payment" };
  return { ok: true as const, paymentId: donation.payment_id };
}
