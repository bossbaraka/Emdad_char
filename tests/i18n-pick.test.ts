import { describe, expect, it } from "vitest";
import { pick } from "@/lib/locales";

describe("localized field picking", () => {
  const row = {
    title_en: "Gaza Food Security Program",
    title_ar: "برنامج الأمن الغذائي في غزة",
    sector_name_en: "Food Security",
    sector_name_ar: "الأمن الغذائي",
  };

  it("resolves snake_case database columns for Arabic", () => {
    expect(pick(row, "title", "ar")).toBe("برنامج الأمن الغذائي في غزة");
  });

  it("resolves snake_case database columns for English", () => {
    expect(pick(row, "title", "en")).toBe("Gaza Food Security Program");
  });

  it("resolves multi-word snake_case fields", () => {
    expect(pick(row, "sector_name", "ar")).toBe("الأمن الغذائي");
    expect(pick(row, "sector_name", "en")).toBe("Food Security");
  });

  it("still resolves camelCase view models", () => {
    expect(pick({ titleEn: "English", titleAr: "عربي" }, "title", "ar")).toBe("عربي");
  });

  it("falls back to the other language when a translation is missing", () => {
    expect(pick({ title_en: "Only English", title_ar: "" }, "title", "ar")).toBe("Only English");
  });

  it("returns an empty string for a null record", () => {
    expect(pick(null, "title", "ar")).toBe("");
  });
});
