import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administration · Emdad Al-Khair",
  robots: { index: false, follow: false },
};

/**
 * Administration is an English-language operations tool, so it is declared LTR
 * regardless of the public site's direction. `data-surface="dark"` gives every
 * focus ring inside the dashboard the light outline colour, including the
 * login screen, which sits on navy.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="en" dir="ltr" data-surface="dark">
      {children}
    </div>
  );
}
