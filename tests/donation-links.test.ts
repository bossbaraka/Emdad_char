import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/donations/route";
import { getSafeDonationLinks, type DonationLink } from "@/lib/donation-links";

const entry = (overrides: Partial<DonationLink> = {}): DonationLink => ({
  id: "bank-transfer",
  title_ar: "تحويل بنكي",
  title_en: "Bank transfer",
  description_ar: "بيانات التحويل الرسمية",
  description_en: "Official transfer details",
  href: "https://donate.example.org/bank",
  icon: "bank",
  ...overrides,
});

describe("donation destination links", () => {
  it("only publishes complete HTTPS destinations", () => {
    const links = getSafeDonationLinks([
      entry(),
      entry({ id: "plain-http", href: "http://donate.example.org" }),
      entry({ id: "placeholder", href: "" }),
      entry({ id: "bad-url", href: "not a URL" }),
    ]);

    expect(links.map((link) => link.id)).toEqual(["bank-transfer"]);
  });

  it("starts with no unverified public donation destinations", () => {
    expect(getSafeDonationLinks()).toEqual([]);
  });

  it("retires public donation submissions without creating a Stripe checkout", async () => {
    const response = await POST();
    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ error: "PUBLIC_DONATION_FORM_RETIRED" });
  });
});
