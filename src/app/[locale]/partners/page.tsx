import type { Metadata } from "next";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Container, PageHeader, Breadcrumb, EmptyState } from "@/components/ui";
import { listPartners } from "@/modules/organization/service";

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

/*
 * Partners.
 *
 * A partnership list, set as a directory: name, category and the specific form
 * of cooperation, with the outbound link on the institution's own name. It is
 * deliberately sober — no logo wall, no implied endorsement beyond what each row
 * states, because a logo wall is exactly how unverified claims get made.
 */

const categoryLabels: Record<string, { en: string; ar: string }> = {
  INSTITUTIONAL: { en: "Coordination", ar: "تنسيق" },
  IMPLEMENTING: { en: "Joint implementation", ar: "تنفيذ مشترك" },
  FUNDING: { en: "Funding", ar: "تمويل" },
  SERVICE: { en: "Service referral", ar: "إحالة خدمية" },
  ACADEMIC: { en: "Academic", ar: "أكاديمي" },
  IN_KIND: { en: "In-kind", ar: "دعم عيني" },
};

export default async function PartnersPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const partners = await listPartners();

  const categories = Array.from(new Set(partners.map((p) => p.category)));

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.partners }]} />}
        kicker={ar ? "العلاقات المؤسسية" : "Institutional relations"}
        title={dict.partners.title}
        lede={dict.partners.subtitle}
        meta={
          <p className="border-t border-rule pt-4 text-[11px] leading-relaxed text-ink-muted">
            {ar
              ? "تُدرَج الجهة هنا بصيغة التعاون المحدّدة فقط. ولا يعني الإدراج أن الجهة تُصادق على المؤسسة أو على محتوى هذا الموقع."
              : "Each institution is listed with its specific form of cooperation only. Inclusion does not mean the institution endorses this organisation or the content of this site."}
          </p>
        }
      />

      <section className="bg-white">
        <Container className="section-pad">
          {partners.length === 0 ? (
            <EmptyState title={ar ? "لا شركاء مدرجون" : "No partners listed"}>
              {ar ? "لم تُدرَج أي جهة بعد." : "No institution has been listed yet."}
            </EmptyState>
          ) : (
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
              <aside className="lg:col-span-3">
                <div className="lg:sticky lg:top-24">
                  <h2 className="rule-label">
                    <span>{ar ? "أنواع التعاون" : "Forms of cooperation"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {categories.map((category) => (
                      <li key={category} className="flex items-baseline justify-between gap-2 text-small">
                        <span className="text-ink-soft">
                          {categoryLabels[category]?.[locale] ?? category}
                        </span>
                        <span className="tabular text-[11px] text-ink-muted">
                          {partners.filter((p) => p.category === category).length}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>

              <div className="lg:col-span-9">
                <div className="overflow-x-auto">
                  <table className="table-editorial">
                    <caption className="mb-3 text-start text-micro text-ink-muted">
                      {ar ? "الجهات الشريكة وصيغة التعاون مع كل منها." : "Partner institutions and the form each cooperation takes."}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{ar ? "الجهة" : "Institution"}</th>
                        <th scope="col">{ar ? "صيغة التعاون" : "Cooperation"}</th>
                        <th scope="col" className="hidden md:table-cell">{ar ? "النطاق" : "Scope"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partners.map((partner) => (
                        <tr key={partner.id}>
                          <td>
                            {partner.website ? (
                              <a
                                href={partner.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-ink underline decoration-rule underline-offset-4 hover:text-brand-700 hover:decoration-brand-400"
                              >
                                {pick(partner, "name", locale)}
                                <span className="sr-only"> ({ar ? "يفتح في نافذة جديدة" : "opens in a new tab"})</span>
                              </a>
                            ) : (
                              <span className="font-medium text-ink">{pick(partner, "name", locale)}</span>
                            )}
                          </td>
                          <td className="text-ink-muted">
                            {categoryLabels[partner.category]?.[locale] ?? partner.category.replace(/_/g, " ")}
                          </td>
                          <td className="hidden max-w-md text-small text-ink-soft md:table-cell">
                            {pick(partner, "desc", locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
