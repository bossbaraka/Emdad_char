import type { Locale } from "./locales";

// The current ledger is single-currency. Add currencies only together with an
// exchange-rate/ledger design; never sum minor units across currencies.
export const SUPPORTED_CURRENCIES = ["USD"] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

/** Amounts are stored as integer minor units (e.g. cents) to avoid float drift. */
export function toMinor(amount: number): number {
  return Math.round(amount * 100);
}

export function toMajor(minor: number): number {
  return Math.round(minor) / 100;
}

export function formatMoney(minor: number, currency: string, locale: Locale) {
  const localeTag = locale === "ar" ? "ar-PS" : "en-US";
  try {
    return new Intl.NumberFormat(localeTag, {
      style: "currency",
      currency,
      maximumFractionDigits: toMajor(minor) % 1 === 0 ? 0 : 2,
    }).format(toMajor(minor));
  } catch {
    return `${toMajor(minor).toFixed(0)} ${currency}`;
  }
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-PS" : "en-US").format(value);
}

export function formatDate(iso: string | Date | null | undefined, locale: Locale) {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-PS" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function percent(raised: number, target: number) {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((raised / target) * 100));
}

export function daysLeft(deadline: string | null | undefined) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}
