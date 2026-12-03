export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export const direction = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** Pick the localized value of a bilingual record field (e.g. titleEn / titleAr). */
export function pick<T extends Record<string, any>>(record: T | null | undefined, field: string, locale: Locale) {
  if (!record) return "";
  const key = locale === "ar" ? `${field}Ar` : `${field}En`;
  return (record[key] ?? record[`${field}En`] ?? record[`${field}Ar`] ?? "") as string;
}
