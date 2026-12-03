import { describe, expect, it, beforeEach } from "vitest";
import { db, cuid, nowIso } from "@/lib/db";
import { applyPaymentSucceeded, applyPaymentFailed, getPaymentByStripeId } from "@/modules/payments/service";
import { claimWebhookEvent, markWebhookProcessed } from "@/modules/payments/webhook";

function makeProject() {
  const id = cuid("prj_");
  db.prepare(
    `INSERT INTO projects (id, slug, title_en, title_ar, desc_en, desc_ar, location, status, published, created_at, updated_at)
     VALUES (?, ?, 'Test project', 'مشروع', '', '', 'Gaza', 'ACTIVE', 1, ?, ?)`,
  ).run(id, `test-${id}`, nowIso(), nowIso());
  return id;
}

function makeDonation(projectId: string | null) {
  const id = cuid("don_");
  db.prepare(
    `INSERT INTO donations (id, amount, currency, type, status, project_id, reference, created_at, updated_at)
     VALUES (?, 10000, 'USD', ?, 'PENDING', ?, ?, ?, ?)`,
  ).run(id, projectId ? "PROJECT" : "GENERAL", projectId, `REF-${id}`, nowIso(), nowIso());
  return id;
}

describe("payment application", () => {
  beforeEach(() => {
    db.prepare("DELETE FROM donations").run();
    db.prepare("DELETE FROM payments").run();
    db.prepare("DELETE FROM projects").run();
    db.prepare("DELETE FROM webhook_events").run();
  });

  it("promotes a pending donation to succeeded exactly once", () => {
    const projectId = makeProject();
    const donationId = makeDonation(projectId);

    const first = applyPaymentSucceeded({
      paymentIntentId: "pi_once",
      amount: 10000,
      currency: "usd",
      metadata: { donationId },
    });
    expect(first.updated).toBe(true);

    const second = applyPaymentSucceeded({
      paymentIntentId: "pi_once",
      amount: 10000,
      currency: "usd",
      metadata: { donationId },
    });
    expect(second.updated).toBe(false);
    expect(second.reason).toBe("already-succeeded");

    const raised = db.prepare("SELECT raised FROM projects WHERE id = ?").get(projectId) as { raised: number };
    expect(raised.raised).toBe(10000);
  });

  it("keeps donation and payment records logically separate", () => {
    const donationId = makeDonation(null);
    applyPaymentSucceeded({ paymentIntentId: "pi_sep", amount: 10000, currency: "usd", metadata: { donationId } });

    const payment = getPaymentByStripeId("pi_sep");
    const donation = db.prepare("SELECT * FROM donations WHERE id = ?").get(donationId) as any;
    expect(payment).toBeTruthy();
    expect(donation.payment_id).toBe(payment!.id);
    expect(donation.status).toBe("SUCCEEDED");
  });

  it("marks a failed payment without crediting the project", () => {
    const projectId = makeProject();
    const donationId = makeDonation(projectId);
    applyPaymentSucceeded({ paymentIntentId: "pi_ok", amount: 10000, currency: "usd", metadata: { donationId } });
    applyPaymentFailed({ paymentIntentId: "pi_bad", amount: 10000, currency: "usd" });

    const project = db.prepare("SELECT raised FROM projects WHERE id = ?").get(projectId) as { raised: number };
    expect(project.raised).toBe(10000);
  });

  it("records an unknown payment intent without inventing a donation", () => {
    const result = applyPaymentSucceeded({ paymentIntentId: "pi_orphan", amount: 500, currency: "usd" });
    expect(result.updated).toBe(false);
    expect(result.reason).toBe("donation-not-found");
  });
});

describe("webhook event claiming", () => {
  beforeEach(() => db.prepare("DELETE FROM webhook_events").run());

  it("claims a new event, and only re-offers it while it is unprocessed", () => {
    expect(claimWebhookEvent("evt_dup", "payment_intent.succeeded", "{}").claimed).toBe(true);
    // An event recorded but not yet completed may be retried by the provider;
    // applyPaymentSucceeded is idempotent, so replaying it is safe.
    expect(claimWebhookEvent("evt_dup", "payment_intent.succeeded", "{}").claimed).toBe(true);
    markWebhookProcessed("evt_dup");
    expect(claimWebhookEvent("evt_dup", "payment_intent.succeeded", "{}").claimed).toBe(false);
  });

  it("re-offers an event that was recorded but never processed", () => {
    claimWebhookEvent("evt_retry", "payment_intent.succeeded", "{}");
    expect(claimWebhookEvent("evt_retry", "payment_intent.succeeded", "{}").claimed).toBe(true);
  });

  it("does not re-offer an event once processed", () => {
    claimWebhookEvent("evt_done", "charge.refunded", "{}");
    markWebhookProcessed("evt_done");
    expect(claimWebhookEvent("evt_done", "charge.refunded", "{}").claimed).toBe(false);
  });
});
