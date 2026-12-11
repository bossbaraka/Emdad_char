import { redirect } from "next/navigation";
import { isLocale } from "@/lib/locales";

/** Keep the shareable link-in-bio route pointed directly at the donation hub. */
export default async function LinktreePage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  redirect(`/${locale}/donate`);
}
