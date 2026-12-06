import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate, formatMoney, formatNumber, percent } from "@/lib/money";
import { Section, ProgressBar, Pill } from "@/components/ui";
import { StatusPill, CampaignCard } from "@/components/cards";
import { ArrowRight, Check, Shield } from "@/components/icons";
import {
  getProjectBySlug,
  listProjectActivities,
  listProjectReports,
} from "@/modules/projects/service";
import { getCampaignsForProject } from "@/modules/campaigns/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const project = getProjectBySlug(params.slug);
  if (!project) return {};
  return { title: pick(project, "title", locale), description: pick(project, "desc", locale).slice(0, 160) };
}

export default async function ProjectDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const project = getProjectBySlug(params.slug);
  if (!project) notFound();
  const activities = listProjectActivities(project.id);
  const reports = listProjectReports(project.id);
  const campaigns = getCampaignsForProject(project.id);
  const funded = percent(project.raised, project.budget);

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-16">
          <nav className="mb-6 text-xs text-ink-muted" aria-label="Breadcrumb">
            <Link href={`/${locale}/projects`} className="hover:underline">
              {dict.projects.title}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-soft">{pick(project, "title", locale)}</span>
          </nav>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <StatusPill status={project.status} locale={locale} />
            {project.sector_name_en && <Pill tone="brand">{pick(project, "sector_name", locale)}</Pill>}
            {project.program_title_en && (
              <Link href={`/${locale}/programs/${project.program_slug}`} className="pill bg-line/70 text-ink-soft hover:bg-line">
                {pick(project, "program_title", locale)}
              </Link>
            )}
          </div>
          <h1 className="h1 max-w-3xl">{pick(project, "title", locale)}</h1>
        </div>
      </header>

      <div className="border-b border-line bg-white">
        {project.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.image_url} alt={pick(project, "title", locale)} className="h-64 w-full object-cover sm:h-96" />
        )}
      </div>

      <Section tone="cream">
        <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="prose-body">
              <p>{pick(project, "desc", locale)}</p>
            </div>

            <dl className="mt-10 grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.target}</dt>
                <dd className="mt-1 font-display text-2xl">{formatNumber(project.target_beneficiaries, locale)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.common.location}</dt>
                <dd className="mt-1 font-display text-2xl">{project.location}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.progress}</dt>
                <dd className="mt-1 font-display text-2xl">{project.progress}%</dd>
              </div>
            </dl>

            <h2 className="h3 mt-10 mb-4">{dict.projects.transparencyNote}</h2>
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <caption className="sr-only">{dict.impact.projectsTable}</caption>
                <thead className="bg-linen text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.projects.budget}</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.projects.raised}</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">{dict.projects.spent}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-line">
                    <td className="px-4 py-4 font-medium">{formatMoney(project.budget, "USD", locale)}</td>
                    <td className="px-4 py-4 font-medium">{formatMoney(project.raised, "USD", locale)}</td>
                    <td className="px-4 py-4 font-medium">
                      {project.verified_spent ? (
                        formatMoney(project.spent, "USD", locale)
                      ) : (
                        <span className="text-ink-muted">{dict.common.unverified}</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {activities.length > 0 && (
              <>
                <h2 className="h3 mt-10 mb-4">{dict.projects.activities}</h2>
                <ul className="space-y-3">
                  {activities.map((activity) => (
                    <li key={activity.id} className="card flex items-start gap-3 p-4">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">{pick(activity, "title", locale)}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">{pick(activity, "desc", locale)}</p>
                      </div>
                      <span className="ms-auto shrink-0">
                        <StatusPill status={activity.status} locale={locale} />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {reports.length > 0 && (
              <>
                <h2 className="h3 mt-10 mb-4">{dict.projects.reports}</h2>
                <ul className="divide-y divide-line overflow-hidden rounded-xl2 border border-line bg-white">
                  {reports.map((report) => (
                    <li key={report.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                      <div>
                        <p className="text-sm font-medium text-ink">{pick(report, "title", locale)}</p>
                        <p className="text-xs text-ink-muted">{formatDate(report.created_at, locale)}</p>
                      </div>
                      {report.file_url ? (
                        <a href={report.file_url} className="btn-secondary btn-sm" download>
                          {dict.reports.download}
                        </a>
                      ) : (
                        <span className="text-xs text-ink-muted">{dict.admin.empty}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {campaigns.length > 0 && (
              <>
                <h2 className="h3 mt-12 mb-4">{dict.projects.relatedCampaigns}</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {campaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} locale={locale} dict={dict} />
                  ))}
                </div>
              </>
            )}
          </div>

          <aside className="space-y-4">
            <div className="card sticky top-24 p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {dict.projects.timeline}
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                {formatDate(project.start_date, locale)} — {formatDate(project.end_date, locale)}
              </p>

              <div className="mt-6 space-y-2">
                <ProgressBar value={funded} label={dict.projects.progress} />
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-display text-xl">{formatMoney(project.raised, "USD", locale)}</span>
                  <span className="text-xs text-ink-muted">
                    / {formatMoney(project.budget, "USD", locale)}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">{dict.common.percent.replace("{{value}}", String(funded))}</p>
              </div>

              <div className="mt-6 border-t border-line pt-6">
                <p className="text-sm font-semibold text-ink">{dict.projects.supportTitle}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{dict.projects.supportBody}</p>
                <Link href={`/${locale}/donate?project=${project.id}`} className="btn-primary mt-4 w-full">
                  {dict.projects.donateButton}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-muted">
                  <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                  {dict.donate.subtitle}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
