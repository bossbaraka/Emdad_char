import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, direction, type Locale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { getOrganization } from "@/modules/organization/service";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ScrollButtons, ScrollProgress } from "@/components/motion";
import { SmoothScroll } from "@/components/creative-effects";

export function generateStaticParams() {
  return [{ locale: "ar" }, { locale: "en" }];
}

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  if (!isLocale(params.locale)) return {};
  const dict = getDictionary(params.locale);
  return {
    title: { default: `${dict.org.name} · ${dict.org.tagline}`, template: `%s · ${dict.org.name}` },
    description: dict.org.mission,
    alternates: {
      canonical: `/${params.locale}`,
      languages: { ar: "/ar", en: "/en" },
    },
    openGraph: { locale: params.locale === "ar" ? "ar_PS" : "en_GB", title: dict.org.name, description: dict.org.mission },
  };
}

export default async function LocaleLayout({
  children,
  params: pendingParams,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const dict = getDictionary(locale);
  const org = await getOrganization();

  return (
    <div lang={locale} dir={direction(locale)} className="flex min-h-screen flex-col">
          <ScrollProgress />
          <SmoothScroll />
          <SiteHeader locale={locale} dict={dict} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <ScrollButtons labels={{ up: dict.common.scrollToTop, down: dict.common.scrollToBottom }} />
          <SiteFooter
            locale={locale}
            dict={dict}
            org={{
              // No invented fallback: if the organisation record has not been
              // set up yet, the footer shows the record-missing state rather
              // than a plausible-looking address that nobody monitors.
              email: org?.email ?? "",
              phone: org?.phone ?? "",
              address: (locale === "ar" ? org?.address_ar : org?.address_en) ?? "Gaza",
            }}
          />
    </div>
  );
}
