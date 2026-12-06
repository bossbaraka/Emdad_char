import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createDonation, getDonationById } from "@/modules/donations/service";
import { deliverDonationReceipt } from "@/modules/donations/receipts";
import { setNotificationAdapter, type Notification } from "@/modules/notifications/service";
import { applyPaymentSucceeded } from "@/modules/payments/service";
import { POST as stripeWebhook } from "@/app/api/webhooks/stripe/route";

const SECRET = "whsec_receipt_test_secret";
const sent: Notification[] = [];

function donate(email: string | null, anonymous = false) {
  return createDonation({
    amount: 5000,
    currency: "USD",
    type: "GENERAL",
    locale: "en",
    projectId: null,
    campaignId: null,
    donorName: anonymous ? null : "Nour",
    donorEmail: anonymous ? null : email,
    anonymous,
    consent: true,
  });
}

function succeed(donationId: string) {
  return applyPaymentSucceeded({
    paymentIntentId: `pi_${donationId}`,
    amount: 5000,
    currency: "usd",
    metadata: { donationId },
  });
}

function signedRequest(payload: unknown) {
  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto.createHmac("sha256", SECRET).update(`${timestamp}.${body}`).digest("hex");
  return new Request("http://localhost/api/webhooks/stripe", {
    method: "POST",
    headers: { "stripe-signature": `t=${timestamp},v1=${signature}`, "content-type": "application/json" },
    body,
  });
}

describe("donation receipts", () => {
  beforeEach(() => {
    db.prepare("DELETE FROM donations").run();
    db.prepare("DELETE FROM donors").run();
    db.prepare("DELETE FROM payments").run();
    db.prepare("DELETE FROM webhook_events").run();
    sent.length = 0;
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
    setNotificationAdapter({
      async send(notification) {
        sent.push(notification);
      },
    });
  });

  it("records a verified delivery without touching payment state", async () => {
    const donation = donate("nour@example.org");
    succeed(donation.id);

    expect(await deliverDonationReceipt(donation.id)).toBe("sent");

    const stored = getDonationById(donation.id)!;
    expect(stored.status).toBe("SUCCEEDED");
    expect(stored.receipt_sent).toBe(1);
    expect(stored.receipt_sent_at).toBeTruthy();
    expect(stored.receipt_attempted_at).toBeTruthy();
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("nour@example.org");
  });

  it("records a failed attempt so an operator can see the gap", async () => {
    const donation = donate("nour@example.org");
    succeed(donation.id);
    setNotificationAdapter({
      async send() {
        throw new Error("smtp down");
      },
    });

    expect(await deliverDonationReceipt(donation.id)).toBe("failed");

    const stored = getDonationById(donation.id)!;
    expect(stored.status).toBe("SUCCEEDED");
    expect(stored.receipt_sent).toBe(0);
    expect(stored.receipt_sent_at).toBeNull();
    expect(stored.receipt_attempted_at).toBeTruthy();
  });

  it("retries after a failure and never clears a recorded delivery", async () => {
    const donation = donate("nour@example.org");
    succeed(donation.id);
    setNotificationAdapter({
      async send() {
        throw new Error("smtp down");
      },
    });
    await deliverDonationReceipt(donation.id);

    setNotificationAdapter({
      async send(notification) {
        sent.push(notification);
      },
    });
    expect(await deliverDonationReceipt(donation.id)).toBe("sent");
    expect(getDonationById(donation.id)!.receipt_sent).toBe(1);

    // A later failure must not erase the evidence that the donor was reached.
    setNotificationAdapter({
      async send() {
        throw new Error("smtp down again");
      },
    });
    await deliverDonationReceipt(donation.id);
    expect(getDonationById(donation.id)!.receipt_sent).toBe(1);
    expect(getDonationById(donation.id)!.receipt_sent_at).toBeTruthy();
  });

  it("does not send a second receipt for the same donation", async () => {
    const donation = donate("nour@example.org");
    succeed(donation.id);
    await deliverDonationReceipt(donation.id);
    expect(await deliverDonationReceipt(donation.id)).toBe("already-sent");
    expect(sent).toHaveLength(1);
  });

  it("skips donations with no donor address", async () => {
    const donation = donate(null, true);
    succeed(donation.id);
    expect(await deliverDonationReceipt(donation.id)).toBe("no-email");
    const stored = getDonationById(donation.id)!;
    expect(stored.receipt_sent).toBe(0);
    expect(stored.receipt_attempted_at).toBeNull();
    expect(sent).toHaveLength(0);
  });

  it("sends a receipt from the verified webhook path", async () => {
    const donation = donate("nour@example.org");
    const response = await stripeWebhook(
      signedRequest({
        id: "evt_receipt_1",
        type: "payment_intent.succeeded",
        data: {
          object: { id: `pi_${donation.id}`, amount_received: 5000, currency: "usd", metadata: { donationId: donation.id } },
        },
      }),
    );

    expect(response.status).toBe(200);
    const stored = getDonationById(donation.id)!;
    expect(stored.status).toBe("SUCCEEDED");
    expect(stored.receipt_sent).toBe(1);
    expect(sent).toHaveLength(1);
  });

  it("keeps the payment confirmed when the receipt adapter fails in a webhook", async () => {
    const donation = donate("nour@example.org");
    setNotificationAdapter({
      async send() {
        throw new Error("smtp down");
      },
    });

    const response = await stripeWebhook(
      signedRequest({
        id: "evt_receipt_2",
        type: "payment_intent.succeeded",
        data: {
          object: { id: `pi_${donation.id}`, amount_received: 5000, currency: "usd", metadata: { donationId: donation.id } },
        },
      }),
    );

    expect(response.status).toBe(200);
    const stored = getDonationById(donation.id)!;
    expect(stored.status).toBe("SUCCEEDED");
    expect(stored.receipt_sent).toBe(0);
    expect(stored.receipt_attempted_at).toBeTruthy();
  });

  it("retries a missed receipt on a later checkout event without duplicating money", async () => {
    const donation = donate("nour@example.org");
    setNotificationAdapter({
      async send() {
        throw new Error("smtp down");
      },
    });

    await stripeWebhook(
      signedRequest({
        id: "evt_retry_1",
        type: "payment_intent.succeeded",
        data: {
          object: { id: `pi_${donation.id}`, amount_received: 5000, currency: "usd", metadata: { donationId: donation.id } },
        },
      }),
    );
    expect(getDonationById(donation.id)!.receipt_sent).toBe(0);

    setNotificationAdapter({
      async send(notification) {
        sent.push(notification);
      },
    });
    const response = await stripeWebhook(
      signedRequest({
        id: "evt_retry_2",
        type: "checkout.session.completed",
        data: {
          object: {
            payment_status: "paid",
            payment_intent: `pi_${donation.id}`,
            amount_total: 5000,
            currency: "usd",
            metadata: { donationId: donation.id },
          },
        },
      }),
    );

    expect(response.status).toBe(200);
    const stored = getDonationById(donation.id)!;
    expect(stored.status).toBe("SUCCEEDED");
    expect(stored.receipt_sent).toBe(1);
    expect(sent).toHaveLength(1);
    expect((db.prepare("SELECT COUNT(*) AS n FROM payments").get() as { n: number }).n).toBe(1);
  });
});
