import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, SectionHeader } from "@/components/ui";
import { getOrganization } from "@/modules/organization/service";
import { listPublishedPrograms } from "@/modules/programs/service";
import { ArrowRight } from "@/components/icons";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.about.title, description: dict.about.subtitle };
}

export default async function AboutPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const org = getOrganization();
  const programs = listPublishedPrograms();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.about}</p>
          <h1 className="h1 max-w-3xl">{dict.about.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.about.subtitle}</p>
        </div>
      </header>

      <Section tone="cream">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="h2 mb-4">{dict.about.missionTitle}</h2>
            <p className="lede">{locale === "ar" ? org?.mission_ar : org?.mission_en}</p>
          </div>
          <div className="rounded-xl2 border border-line bg-white p-8">
            <h2 className="h3 mb-4">{dict.about.visionTitle}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{locale === "ar" ? org?.vision_ar : org?.vision_en}</p>
            <div className="mt-6 border-t border-line pt-5 text-sm">
              <p className="font-semibold text-ink">{dict.contact.officeTitle}</p>
              <p className="mt-1 text-ink-muted">{locale === "ar" ? org?.address_ar : org?.address_en}</p>
              <p className="mt-1 text-ink-muted" dir="ltr">
                {org?.phone}
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="white">
        <SectionHeader eyebrow={dict.about.valuesTitle} title={dict.about.valuesTitle} body={dict.about.valuesSub} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dict.about.values.map((value, i) => (
            <div key={value.title} className="rounded-xl2 border border-line p-6">
              <span className="mb-4 grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-base font-semibold text-ink">{value.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{value.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="sand">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div>
            <h2 className="h2">{dict.about.areasTitle}</h2>
            <p className="lede mt-4">{dict.about.areasBody}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {programs.map((program) => (
              <li key={program.id}>
                <Link
                  href={`/${locale}/programs/${program.slug}`}
                  className="card flex items-center justify-between gap-3 p-4 transition-shadow hover:shadow-md"
                >
                  <span className="text-sm font-medium text-ink">{pick(program, "title", locale)}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-600 rtl:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
