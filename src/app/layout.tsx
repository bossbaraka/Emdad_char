import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Emdad Al-Khair Foundation", template: "%s · Emdad Al-Khair" },
  description:
    "Emdad Al-Khair Foundation delivers principled humanitarian assistance across Gaza — food, shelter, health and education.",
  // Canonical URLs must come from the deployment. Using a placeholder domain
  // would publish wrong canonical links and social previews, so it is only set
  // when the environment actually knows its public address.
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  openGraph: { type: "website", siteName: "Emdad Al-Khair Foundation" },
  robots: { index: true, follow: true },
};

/**
 * The document element.
 *
 * `lang` and `dir` belong on `<html>`: screen readers, hyphenation and the
 * `:lang()` styles all read them from the root, and wrapping English content in
 * `<html lang="ar" dir="rtl">` makes every English page announce itself as
 * Arabic. The value comes from the middleware, which knows the URL segment.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = (await headers()).get("x-emdad-locale") === "en" ? "en" : "ar";
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
