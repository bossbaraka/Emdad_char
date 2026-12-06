import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary, t } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { Section, SectionHeader, Stat, ProgressBar, Pill } from "@/components/ui";
import { statusLabel } from "@/components/cards";
import { impactSummary, transparencyTable } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.impact.title, description: dict.impact.subtitle };
}

export default async function ImpactPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const summary = impactSummary();
  const rows = transparencyTable();
  const maxSector = Math.max(1, ...summary.bySector.map((s) => s.beneficiaries));

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.impact}</p>
          <h1 className="h1">{dict.impact.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.impact.subtitle}</p>
        </div>
      </header>

      <Section tone="brand" className="py-14">
        <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <Stat value={formatMoney(summary.projects.raised, "USD", locale)} label={dict.impact.totalRaised} />
          <Stat
            value={formatMoney(summary.projects.verified_spent, "USD", locale)}
            label={dict.impact.totalSpent}
            hint={dict.common.verifyNote}
          />
          <Stat
            value={formatNumber(summary.projects.target_beneficiaries, locale)}
            label={dict.impact.beneficiaries}
            hint={dict.common.verifyNote}
          />
          <Stat value={formatNumber(summary.projects.active, locale)} label={dict.impact.activeProjects} />
        </dl>
      </Section>

      <Section tone="cream">
        <SectionHeader title={dict.impact.bySector} body={dict.impact.note} />
        <div className="space-y-5">
          {summary.bySector.map((sector) => (
            <div key={sector.slug} className="grid gap-3 sm:grid-cols-[220px_1fr_auto] sm:items-center">
              <p className="text-sm font-medium text-ink">{pick(sector, "name", locale)}</p>
              <ProgressBar
                value={(sector.beneficiaries / maxSector) * 100}
                label={`${pick(sector, "name", locale)}: ${sector.beneficiaries}`}
              />
              <p className="text-sm text-ink-muted sm:text-end">
                {t(dict.common.beneficiaries, { count: formatNumber(sector.beneficiaries, locale) })}
                <span className="mx-1.5 text-line">·</span>
                {formatNumber(sector.projects, locale)} {dict.nav.projects}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="white">
        <SectionHeader title={dict.impact.projectsTable} body={dict.projects.transparencyNote} />
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">{dict.impact.projectsTable}</caption>
            <thead className="bg-linen text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.admin.colTitle}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.programs.sector}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{dict.projects.budget}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{dict.projects.raised}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{dict.projects.spent}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{dict.projects.target}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-4 py-3.5">
                    <Link href={`/${locale}/projects/${row.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                      {pick(row, "title", locale)}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-ink-muted">{pick(row, "sector_name", locale)}</td>
                  <td className="px-4 py-3.5 text-end tabular-nums">{formatMoney(row.budget, "USD", locale)}</td>
                  <td className="px-4 py-3.5 text-end tabular-nums">{formatMoney(row.raised, "USD", locale)}</td>
                  <td className="px-4 py-3.5 text-end tabular-nums">
                    {row.verified_spent ? (
                      formatMoney(row.spent, "USD", locale)
                    ) : (
                      <span className="text-xs text-ink-muted">{dict.common.unverified}</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-end tabular-nums">{formatNumber(row.target_beneficiaries, locale)}</td>
                  <td className="px-4 py-3.5">
                    <Pill tone={row.status === "ACTIVE" ? "success" : "neutral"}>{statusLabel(row.status, locale)}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
