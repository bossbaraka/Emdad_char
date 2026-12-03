import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Emdad Charitable Foundation", template: "%s · Emdad" },
  description:
    "Emdad Charitable Foundation delivers principled humanitarian assistance across Gaza — food, shelter, health and education.",
  metadataBase: new URL("https://emdad.example"),
  openGraph: { type: "website", siteName: "Emdad Charitable Foundation" },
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
