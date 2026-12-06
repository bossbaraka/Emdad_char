import { db, nowIso } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { donationReceipt } from "@/modules/notifications/service";
import { getDonationById } from "./service";

/**
 * Records the outcome of a receipt delivery attempt.
 *
 * `receipt_sent_at` is the evidence that a donor actually received something,
 * so it never regresses. A failed attempt leaves `receipt_sent = 0` and a
 * timestamp in `receipt_attempted_at`, which is what an operator sees in the
 * admin donation table. Financial fields are untouched: a receipt failure must
 * never change a confirmed donation.
 */
export function recordReceiptDelivery(donationId: string, delivered: boolean) {
  const at = nowIso();
  db.prepare(
    `UPDATE donations SET
       receipt_attempted_at = ?,
       receipt_sent = MAX(receipt_sent, ?),
       receipt_sent_at = CASE WHEN ? = 1 THEN COALESCE(receipt_sent_at, ?) ELSE receipt_sent_at END
     WHERE id = ?`,
  ).run(at, delivered ? 1 : 0, delivered ? 1 : 0, at, donationId);
}

export type ReceiptOutcome = "sent" | "already-sent" | "no-email" | "not-found" | "failed";

/**
 * Sends the receipt for a confirmed donation at most once per delivery.
 *
 * Callers must keep the payment state and the notification state separate: the
 * donation is already SUCCEEDED before this runs, so a thrown/failed receipt
 * can be retried by the provider webhook without duplicating money.
 */
export async function deliverDonationReceipt(donationId: string): Promise<ReceiptOutcome> {
  const donation = getDonationById(donationId);
  if (!donation) return "not-found";
  if (donation.receipt_sent === 1) return "already-sent";
  if (!donation.donor_email) return "no-email";

  const delivered = await donationReceipt(
    donation.donor_email,
    donation.reference,
    formatMoney(donation.amount, donation.currency, "en"),
  );
  recordReceiptDelivery(donation.id, delivered);
  return delivered ? "sent" : "failed";
}
