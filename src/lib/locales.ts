export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export const direction = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** camelCase → snake_case, so `sectorName` also matches `sector_name`. */
function toSnake(key: string) {
  return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

function read(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  if (typeof value === "string" && value.length > 0) return value;
  const snake = record[toSnake(key)];
  if (typeof snake === "string" && snake.length > 0) return snake;
  return undefined;
}

/**
 * Pick the localized value of a bilingual record field.
 *
 * Content entities store paired columns (`title_en` / `title_ar`), while some
 * call sites pass camelCase view models (`titleEn` / `titleAr`). Both shapes
 * are resolved here, with a fallback to the other language so a missing
 * translation degrades to the available text instead of an empty element.
 */
export function pick<T extends Record<string, any>>(record: T | null | undefined, field: string, locale: Locale) {
  if (!record) return "";
  const preferred = locale === "ar" ? "Ar" : "En";
  const fallback = locale === "ar" ? "En" : "Ar";
  return (
    read(record, `${field}${preferred}`) ??
    read(record, `${field}${fallback}`) ??
    (typeof record[field] === "string" ? (record[field] as string) : "") ??
    ""
  );
}

/** The same lookup, but returns `undefined` rather than "" so callers can test emptiness. */
export function pickOrUndefined<T extends Record<string, any>>(
  record: T | null | undefined,
  field: string,
  locale: Locale,
): string | undefined {
  const value = pick(record, field, locale);
  return value === "" ? undefined : value;
}
