import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administration · Emdad",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div lang="en" dir="ltr">{children}</div>;
}
