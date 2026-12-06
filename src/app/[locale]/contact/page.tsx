import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section } from "@/components/ui";
import { ContactForm } from "@/components/forms";
import { getOrganization } from "@/modules/organization/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.contact.title, description: dict.contact.subtitle };
}

export default async function ContactPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const org = getOrganization();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.contact}</p>
          <h1 className="h1">{dict.contact.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.contact.subtitle}</p>
        </div>
      </header>

      <Section tone="cream">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div className="card p-6 sm:p-8">
            <h2 className="h3 mb-6">{dict.contact.formTitle}</h2>
            <ContactForm dict={dict} locale={locale} />
          </div>
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="text-sm font-semibold text-ink">{dict.contact.officeTitle}</h2>
              <address className="mt-3 space-y-1.5 text-sm not-italic text-ink-soft">
                <p>{locale === "ar" ? org?.address_ar : org?.address_en}</p>
                <p>
                  <a href={`mailto:${org?.email}`} className="text-brand-700 hover:underline">
                    {org?.email}
                  </a>
                </p>
                <p dir="ltr">{org?.phone}</p>
              </address>
              <p className="mt-4 border-t border-line pt-4 text-xs text-ink-muted">{dict.contact.hours}</p>
            </div>
            <div className="overflow-hidden rounded-xl2 border border-line bg-brand-50">
              <div className="aspect-[4/3] w-full bg-[radial-gradient(circle_at_30%_30%,#aecdbf_0%,#d6e6df_45%,#eef4f1_100%)] p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{dict.common.location}</p>
                <p className="mt-2 font-display text-xl text-brand-800">Gaza City · 31.5°N 34.4°E</p>
                <p className="mt-1 text-xs text-brand-700/70">Al-Rimal Street, Gaza Strip</p>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
