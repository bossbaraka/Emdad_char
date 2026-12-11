export type DonationLinkIcon = "bank" | "paypal" | "card" | "wallet" | "link";

export interface DonationLink {
  id: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  href: string;
  icon: DonationLinkIcon;
}

/**
 * Official giving destinations shown on the public donation hub.
 *
 * Add only verified, HTTPS donation URLs here. Each entry supplies its own
 * bilingual copy and icon, so new methods can be added without changing the
 * page component. Leave the list empty until an official destination is ready.
 */
export const DONATION_LINKS: readonly DonationLink[] = [
  // Example entry (replace every field with the organisation's verified details):
  // {
  //   id: "bank-transfer",
  //   title_ar: "تحويل بنكي",
  //   title_en: "Bank transfer",
  //   description_ar: "بيانات التحويل الرسمية",
  //   description_en: "Official bank transfer details",
  //   href: "https://your-approved-donation-link.example",
  //   icon: "bank",
  // },
];

/** Reject placeholders, non-HTTPS URLs and malformed destinations. */
export function getSafeDonationLinks(links: readonly DonationLink[] = DONATION_LINKS) {
  return links.filter((link) => {
    if (!link.id || !link.title_ar || !link.title_en || !link.href) return false;
    try {
      const url = new URL(link.href);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  });
}
