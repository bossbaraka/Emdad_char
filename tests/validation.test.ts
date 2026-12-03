import { describe, expect, it } from "vitest";
import { donationSchema, contactSchema, projectSchema } from "@/lib/validation";

describe("donation input validation", () => {
  it("rejects amounts below the minimum", () => {
    const result = donationSchema.safeParse({ amount: 100, currency: "USD", type: "GENERAL", donorEmail: "a@b.co" });
    expect(result.success).toBe(false);
  });

  it("requires a project for project-designated gifts", () => {
    const result = donationSchema.safeParse({ amount: 5000, currency: "USD", type: "PROJECT", donorEmail: "a@b.co" });
    expect(result.success).toBe(false);
  });

  it("requires an email unless the donor is anonymous", () => {
    expect(donationSchema.safeParse({ amount: 5000, type: "GENERAL" }).success).toBe(false);
    expect(donationSchema.safeParse({ amount: 5000, type: "GENERAL", anonymous: true }).success).toBe(true);
  });

  it("accepts a well-formed donation", () => {
    const result = donationSchema.safeParse({ amount: 2500, currency: "USD", type: "GENERAL", donorEmail: "donor@example.org" });
    expect(result.success).toBe(true);
  });
});

describe("contact + project validation", () => {
  it("rejects an invalid email", () => {
    expect(contactSchema.safeParse({ type: "GENERAL", name: "A", email: "nope", subject: "S", message: "Long enough message" }).success).toBe(false);
  });

  it("rejects an unknown inquiry type", () => {
    expect(contactSchema.safeParse({ type: "SPAM", name: "A", email: "a@b.co", subject: "S", message: "Long enough message" }).success).toBe(false);
  });

  it("rejects an invalid project status", () => {
    expect(projectSchema.safeParse({ titleEn: "T", titleAr: "ت", status: "SOMETHING" }).success).toBe(false);
  });

  it("rejects progress above 100", () => {
    expect(projectSchema.safeParse({ titleEn: "T", titleAr: "ت", progress: 140 }).success).toBe(false);
  });
});
