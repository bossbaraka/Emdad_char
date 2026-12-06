import type { Metadata } from "next";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate } from "@/lib/money";
import { Section, EmptyState, Pill } from "@/components/ui";
import { listPublicReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.reports.title, description: dict.reports.subtitle };
}

export default async function ReportsPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const reports = listPublicReports();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.reports}</p>
          <h1 className="h1">{dict.reports.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.reports.subtitle}</p>
        </div>
      </header>
      <Section>
        {reports.length === 0 ? (
          <EmptyState>{dict.reports.none}</EmptyState>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl2 border border-line bg-white">
            {reports.map((report) => (
              <li key={report.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <Pill tone="brand">{report.type}</Pill>
                    {report.project_title_en && (
                      <span className="text-xs text-ink-muted">{pick(report, "project_title", locale)}</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-ink">{pick(report, "title", locale)}</p>
                  <p className="text-xs text-ink-muted">{formatDate(report.created_at, locale)}</p>
                </div>
                {report.file_url ? (
                  <a href={report.file_url} className="btn-secondary btn-sm shrink-0" download>
                    {dict.reports.download}
                  </a>
                ) : (
                  <span className="text-xs text-ink-muted">{dict.common.loading}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
