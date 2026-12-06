import type { Metadata } from "next";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Next.js requires the root document elements. Locale and admin layouts
  // override lang/dir on their wrappers for English and Arabic subtrees.
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
