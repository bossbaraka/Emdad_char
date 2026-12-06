import type { Locale } from "./locales";

// The current ledger is single-currency. Add currencies only together with an
// exchange-rate/ledger design; never sum minor units across currencies.
export const SUPPORTED_CURRENCIES = ["USD"] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Figures on this site are always set in Latin digits, in both languages.
 *
 * Arabic-Indic digits (٤٢٬٠٠٠) are the right choice for prose, but these pages
 * are financial records: a donor comparing $16,592 on this site against a
 * receipt, a bank statement or an audit line needs the same glyphs. Latin
 * digits with Arabic grouping and an Arabic currency suffix keep the record
 * comparable while still reading naturally in an RTL sentence.
 */
const NUMERIC_LOCALE = "en-US";

/** Amounts are stored as integer minor units (e.g. cents) to avoid float drift. */
export function toMinor(amount: number): number {
  return Math.round(amount * 100);
}

export function toMajor(minor: number): number {
  return Math.round(minor) / 100;
}

export function formatNumber(value: number, _locale?: Locale) {
  return new Intl.NumberFormat(NUMERIC_LOCALE).format(value);
}

/**
 * Money. The currency symbol leads in English and trails in Arabic, which is
 * how a costed line reads in each language.
 */
export function formatMoney(minor: number, currency: string, locale: Locale) {
  const major = toMajor(minor);
  const digits = major % 1 === 0 ? 0 : 2;
  const amount = new Intl.NumberFormat(NUMERIC_LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(major);

  const symbol =
    currency === "USD" ? "$" : new Intl.NumberFormat("en-US", { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;

  // A single non-breaking space keeps the symbol and the figure on one line.
  return locale === "ar" ? `${amount}\u00a0${symbol}` : `${symbol}${amount}`;
}

export function formatDate(iso: string | Date | null | undefined, locale: Locale) {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-PS-u-nu-latn-ca-gregory" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/** Short date for archive columns and tables: "12 Mar 2025". */
export function formatDateShort(iso: string | Date | null | undefined, locale: Locale) {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-PS-u-nu-latn-ca-gregory" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

/** Month-and-year only, for document dates. */
export function formatMonth(iso: string | Date | null | undefined, locale: Locale) {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-PS-u-nu-latn-ca-gregory" : "en-GB", {
    year: "numeric",
    month: "long",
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
