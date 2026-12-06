import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { createDonation } from "@/modules/donations/service";
import { toMinor, percent, daysLeft } from "@/lib/money";

describe("donation creation", () => {
  beforeEach(() => {
    db.prepare("DELETE FROM donations").run();
    db.prepare("DELETE FROM donors").run();
  });

  it("starts PENDING regardless of what the client sends", () => {
    const donation = createDonation({
      amount: 5000,
      currency: "USD",
      type: "GENERAL",
      locale: "en",
      projectId: null,
      campaignId: null,
      donorName: "Test",
      donorEmail: "test@example.org",
      anonymous: false,
      consent: true,
    });
    expect(donation.status).toBe("PENDING");
    expect(donation.reference).toMatch(/^DN-/);
  });

  it("does not persist donor identity for anonymous gifts", () => {
    const donation = createDonation({
      amount: 1000,
      currency: "USD",
      type: "GENERAL",
      locale: "en",
      projectId: null,
      campaignId: null,
      donorName: "Should not persist",
      donorEmail: "anon@example.org",
      anonymous: true,
      consent: true,
    });
    expect(donation.donor_id).toBeNull();
    expect(donation.donor_email).toBeNull();
    expect(donation.donor_name).toBeNull();
  });

  it("creates a donor record once per email", () => {
    const email = "repeat@example.org";
    for (let i = 0; i < 3; i++) {
      createDonation({ amount: 1000, currency: "USD", type: "GENERAL", locale: "en", projectId: null, campaignId: null, donorName: "R", donorEmail: email, anonymous: false, consent: true });
    }
    const donors = db.prepare("SELECT COUNT(*) AS c FROM donors WHERE email = ?").get(email) as { c: number };
    expect(donors.c).toBe(1);
  });
});

describe("money helpers", () => {
  it("converts to minor units without float drift", () => {
    expect(toMinor(19.99)).toBe(1999);
    expect(toMinor(0.1 + 0.2)).toBe(30);
  });

  it("clamps progress between 0 and 100", () => {
    expect(percent(50, 100)).toBe(50);
    expect(percent(200, 100)).toBe(100);
    expect(percent(50, 0)).toBe(0);
  });

  it("returns null days left when there is no deadline", () => {
    expect(daysLeft(null)).toBeNull();
    expect(daysLeft(new Date(Date.now() + 86400000 * 2).toISOString())).toBeGreaterThan(0);
  });
});
