import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, direction, type Locale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { getOrganization } from "@/modules/organization/service";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function generateStaticParams() {
  return [{ locale: "ar" }, { locale: "en" }];
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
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

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const dict = getDictionary(locale);
  const org = getOrganization();

  return (
    <div lang={locale} dir={direction(locale)} className="flex min-h-screen flex-col">
      <SiteHeader locale={locale} dict={dict} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter
        locale={locale}
        dict={dict}
        org={{
          email: org?.email ?? "info@emdad.org",
          phone: org?.phone ?? "+970 8 282 4400",
          address: (locale === "ar" ? org?.address_ar : org?.address_en) ?? "Gaza",
        }}
      />
    </div>
  );
}
