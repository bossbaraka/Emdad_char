import type { Metadata } from "next";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState } from "@/components/ui";
import { listPartners } from "@/modules/organization/service";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.partners.title, description: dict.partners.subtitle };
}

export default async function PartnersPage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const partners = listPartners();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.partners}</p>
          <h1 className="h1">{dict.partners.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.partners.subtitle}</p>
        </div>
      </header>
      <Section>
        {partners.length === 0 ? (
          <EmptyState>{dict.common.noResults}</EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner, i) => (
              <Reveal key={partner.id} delay={Math.min(i, 6) * 70}>
                <article className="card hover-lift flex h-full flex-col p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">
                      {(locale === "ar"
                        ? partner.name_ar
                        : partner.name_en
                      ).slice(0, 2)}
                    </span>
                    <span className="pill bg-line/70 text-ink-soft">
                      {partner.category.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-ink">
                    {pick(partner, "name", locale)}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {pick(partner, "desc", locale)}
                  </p>
                  {partner.website && (
                    <a
                      href={partner.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      {dict.partners.website} ↗
                    </a>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
