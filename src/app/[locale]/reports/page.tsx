import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMonth, formatNumber } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, EmptyState, Pill } from "@/components/ui";
import { listPublicReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.reports.title, description: dict.reports.subtitle };
}

/*
 * Reports archive.
 *
 * Modelled on how a research institute publishes: a document is a record with
 * a type, a date, an owning project and a download. The archive is organised by
 * document type (the way a reader looks for it) and presented in a table with
 * aligned dates, not as a stack of cards.
 *
 * Figures and reach are not claimed here — this page only lists what exists.
 */

const typeLabels: Record<string, { en: string; ar: string }> = {
  ANNUAL: { en: "Annual report", ar: "تقرير سنوي" },
  FINANCIAL: { en: "Financial statements", ar: "بيانات مالية" },
  AUDIT: { en: "Audit", ar: "تدقيق" },
  PROGRAM: { en: "Programme report", ar: "تقرير برنامج" },
  PROJECT: { en: "Project report", ar: "تقرير مشروع" },
  POLICY: { en: "Policy", ar: "سياسات" },
};

function typeLabel(type: string, locale: "ar" | "en") {
  return typeLabels[type]?.[locale] ?? type;
}

export default async function ReportsPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const reports = await listPublicReports();

  // Group by year of publication, newest first — the way an archive is browsed.
  const byYear = new Map<string, typeof reports>();
  for (const report of reports) {
    const year = new Date(report.created_at).getFullYear().toString();
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year)!.push(report);
  }
  const years = Array.from(byYear.keys()).sort((a, b) => Number(b) - Number(a));

  const types = Array.from(new Set(reports.map((r) => r.type)));
  const available = reports.filter((r) => r.file_url).length;

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.reports }]} />}
        kicker={ar ? "الأرشيف" : "Archive"}
        title={dict.reports.title}
        lede={dict.reports.subtitle}
        meta={
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 text-micro">
            <div>
              <dt className="text-ink-muted">{ar ? "وثائق منشورة" : "Documents"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(reports.length, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "ملفات متاحة" : "Files available"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(available, locale)}</dd>
            </div>
          </dl>
        }
      />

      <section className="bg-white">
        <Container className="section-pad">
          {reports.length === 0 ? (
            <EmptyState title={ar ? "لا وثائق منشورة" : "No documents published"}>
              {dict.reports.none}
            </EmptyState>
          ) : (
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
              {/* Contents rail: document types, then years. */}
              <aside className="lg:col-span-3">
                <div className="lg:sticky lg:top-24">
                  <h2 className="rule-label">
                    <span>{ar ? "حسب النوع" : "By type"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {types.map((type) => (
                      <li key={type} className="flex items-baseline justify-between gap-2 text-small">
                        <span className="text-ink-soft">{typeLabel(type, locale)}</span>
                        <span className="tabular text-[11px] text-ink-muted">
                          {reports.filter((r) => r.type === type).length}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <h2 className="rule-label mt-8">
                    <span>{ar ? "حسب السنة" : "By year"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {years.map((year) => (
                      <li key={year} className="flex items-baseline justify-between gap-2 text-small">
                        <a href={`#year-${year}`} className="tabular text-ink-soft hover:text-brand-700 hover:underline">
                          {year}
                        </a>
                        <span className="tabular text-[11px] text-ink-muted">{byYear.get(year)!.length}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8 border border-rule bg-paper p-4">
                    <p className="text-[11px] leading-relaxed text-ink-muted">
                      {ar
                        ? "لا تُدرَج أي وثيقة هنا قبل اعتمادها ونشرها. وإذا لم يكن الملف متاحًا بعد، يُذكر ذلك صريحًا بدل توفير رابط لا يعمل."
                        : "A document is listed here only once it has been approved and published. Where a file is not yet available, that is stated rather than linked to a broken download."}
                    </p>
                  </div>
                </div>
              </aside>

              {/* The archive itself. */}
              <div className="lg:col-span-9">
                {years.map((year) => (
                  <section key={year} id={`year-${year}`} className="mb-12 scroll-mt-28 last:mb-0">
                    <div className="flex items-baseline gap-4">
                      <h2 className="font-display text-h2 font-semibold tabular text-ink">{year}</h2>
                      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                      <span className="tabular text-micro text-ink-muted">
                        {byYear.get(year)!.length} {ar ? "وثيقة" : "documents"}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="table-editorial mt-3">
                        <caption className="sr-only">
                          {ar ? `وثائق سنة ${year}` : `Documents published in ${year}`}
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">{ar ? "الوثيقة" : "Document"}</th>
                            <th scope="col" className="hidden sm:table-cell">{dict.reports.type}</th>
                            <th scope="col" className="num hidden md:table-cell">{ar ? "التاريخ" : "Date"}</th>
                            <th scope="col" className="w-28"><span className="sr-only">{dict.reports.download}</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {byYear.get(year)!.map((report) => (
                            <tr key={report.id}>
                              <td>
                                <p className="font-medium text-ink">{pick(report, "title", locale)}</p>
                                {report.project_title_en && (
                                  <p className="mt-0.5 text-[11px] text-ink-muted">
                                    {pick(report, "project_title", locale)}
                                  </p>
                                )}
                              </td>
                              <td className="hidden sm:table-cell">
                                <Pill tone="outline">{typeLabel(report.type, locale)}</Pill>
                              </td>
                              <td className="num hidden text-ink-soft md:table-cell">
                                {formatMonth(report.created_at, locale)}
                              </td>
                              <td className="text-end">
                                {report.file_url ? (
                                  <a href={report.file_url} download className="link text-micro">
                                    {dict.reports.download}
                                  </a>
                                ) : (
                                  <span className="text-[11px] text-ink-muted">{ar ? "غير متاح" : "Unavailable"}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ))}

                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-rule pt-5 text-small">
                  <Link href={`/${locale}/impact`} className="link-arrow">
                    {ar ? "الأثر والمساءلة" : "Impact and accountability"}
                  </Link>
                  <Link href={`/${locale}/contact`} className="link-quiet text-small">
                    {ar ? "طلب وثيقة معيّنة" : "Request a specific document"}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
