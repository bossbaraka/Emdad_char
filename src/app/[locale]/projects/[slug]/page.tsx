import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate, formatDateShort, formatMoney, formatNumber, percent } from "@/lib/money";
import { Container, Breadcrumb, ProgressBar, Pill, VerifyMark } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { ArrowRight, Check } from "@/components/icons";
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
  const project = await getProjectBySlug(params.slug);
  if (!project) return {};
  return { title: pick(project, "title", locale), description: pick(project, "desc", locale).slice(0, 160) };
}

/*
 * Project record.
 *
 * The page is organised like a project file rather than a landing page:
 *
 *   header        — identity, status, location, and the one action;
 *   financials    — a four-line ledger above the fold of the body column, with
 *                   the verification state of each figure printed beside it;
 *   narrative     — what the project does;
 *   activities    — the delivery steps and their state;
 *   documents     — published reporting, or an explicit "not yet published";
 *   campaigns     — any live appeals attached to this project;
 *   sidebar       — timeline, designated giving, and the transparency note.
 */
export default async function ProjectDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const project = await getProjectBySlug(params.slug);
  if (!project) notFound();

  const activities = await listProjectActivities(project.id);
  const reports = await listProjectReports(project.id);
  const campaigns = await getCampaignsForProject(project.id);
  const funded = percent(project.raised, project.budget);

  return (
    <>
      <header className="border-b border-rule bg-white">
        <Container className="pb-8 pt-8">
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { href: `/${locale}/projects`, label: dict.projects.title },
              { label: pick(project, "title", locale) },
            ]}
          />

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <StatusPill status={project.status} locale={locale} />
                {project.sector_name_en && <Pill tone="outline">{pick(project, "sector_name", locale)}</Pill>}
                {project.program_title_en && project.program_slug && (
                  <Link
                    href={`/${locale}/programs/${project.program_slug}`}
                    className="text-micro text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-600"
                  >
                    {pick(project, "program_title", locale)}
                  </Link>
                )}
              </div>
              <h1 className="h1 mt-4 text-[1.9rem] sm:text-[2.4rem]">{pick(project, "title", locale)}</h1>
              <p className="mt-3 max-w-2xl text-lede text-ink-soft">{pick(project, "desc", locale)}</p>
            </div>

            <aside className="lg:col-span-4">
              <div className="border border-rule bg-paper p-5">
                <p className="text-kicker font-semibold uppercase text-ink-muted">
                  {ar ? "التمويل" : "Funding"}
                </p>
                <div className="mt-2 flex items-baseline justify-between gap-3">
                  <p className="tabular font-display text-[1.75rem] font-semibold leading-none text-ink">
                    {formatMoney(project.raised, "USD", locale)}
                  </p>
                  <span className="tabular text-micro text-ink-muted">/ {formatMoney(project.budget, "USD", locale)}</span>
                </div>
                <ProgressBar value={funded} className="mt-3" label={`${dict.projects.progress}: ${funded}%`} />
                <p className="mt-2 text-[11px] text-ink-muted">
                  {dict.common.percent.replace("{{value}}", String(funded))}
                </p>
                <Link href={`/${locale}/donate?project=${project.id}`} className="btn-primary mt-4 w-full">
                  {dict.projects.donateButton}
                </Link>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">{dict.projects.supportBody}</p>
              </div>
            </aside>
          </div>
        </Container>
      </header>

      {project.image_url && (
        <div className="border-b border-rule bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.image_url}
            alt={
              ar
                ? "صورة موثّقة المصدر تُظهر سياق العمل الميداني في غزة."
                : "A credited documentary photograph showing the field context in Gaza."
            }
            className="photo mx-auto max-h-[440px] w-full max-w-wide object-cover"
          />
          <Container className="py-2">
            <p className="text-[11px] text-ink-muted">
              {ar ? "صورة توضيحية موثّقة المصدر." : "Illustrative, credited photograph."}{" "}
              <Link href={`/${locale}/image-credits`} className="link-quiet">
                {ar ? "المصادر" : "Credits"}
              </Link>
            </p>
          </Container>
        </div>
      )}

      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              {/* Financial ledger, with verification state on every line. */}
              <div className="rule-label">
                <span>{ar ? "السجل المالي" : "Financial record"}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </div>
              <dl className="mt-1 grid gap-0 sm:grid-cols-2">
                <LedgerRow label={dict.projects.budget} value={formatMoney(project.budget, "USD", locale)} note={ar ? "مُقرّة عند الاعتماد" : "set at approval"} />
                <LedgerRow
                  label={dict.projects.raised}
                  value={formatMoney(project.raised, "USD", locale)}
                  note={ar ? "محسوب من تبرعات مؤكدة" : "computed from confirmed donations"}
                  verified
                />
                <LedgerRow
                  label={dict.projects.spent}
                  value={project.verified_spent ? formatMoney(project.spent, "USD", locale) : (ar ? "بانتظار التحقق" : "Awaiting verification")}
                  note={ar ? "مُطابَق مع الفواتير" : "reconciled to receipts"}
                  verified={Boolean(project.verified_spent)}
                  pending={!project.verified_spent}
                />
                <LedgerRow
                  label={dict.projects.target}
                  value={formatNumber(project.target_beneficiaries, locale)}
                  note={ar ? "عدد مستهدف للتخطيط" : "planning target, not a result"}
                />
              </dl>
              <p className="mt-4 max-w-2xl text-[11px] leading-relaxed text-ink-muted">
                {dict.projects.transparencyNote}
              </p>

              {/* Narrative */}
              <div className="mt-12">
                <div className="rule-label">
                  <span>{ar ? "وصف العمل" : "What this project does"}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                </div>
                <div className="prose-body mt-4">
                  <p>{pick(project, "desc", locale)}</p>
                </div>
              </div>

              {/* Activities */}
              {activities.length > 0 && (
                <div className="mt-12">
                  <div className="rule-label">
                    <span>{dict.projects.activities}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </div>
                  <ol className="mt-1">
                    {activities.map((activity, i) => (
                      <li key={activity.id} className="grid grid-cols-[2rem_1fr_auto] items-start gap-3 border-b border-rule py-4">
                        <span className="tabular pt-0.5 text-micro text-clay-400">{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <p className="text-small font-semibold text-ink">{pick(activity, "title", locale)}</p>
                          <p className="mt-0.5 text-small text-ink-muted">{pick(activity, "desc", locale)}</p>
                        </div>
                        <StatusPill status={activity.status} locale={locale} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Documents */}
              <div className="mt-12">
                <div className="rule-label">
                  <span>{dict.projects.reports}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                </div>
                {reports.length === 0 ? (
                  <p className="mt-4 border border-dashed border-rule px-4 py-5 text-small text-ink-muted">
                    {ar
                      ? "لم تُنشَر أي وثيقة لهذا المشروع بعد. تُضاف الوثائق إلى أرشيف التقارير عند اعتمادها."
                      : "No document has been published for this project yet. Documents are added to the reports archive once approved."}
                  </p>
                ) : (
                  <ul className="mt-1">
                    {reports.map((report) => (
                      <li key={report.id} className="flex flex-col gap-2 border-b border-rule py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-small font-medium text-ink">{pick(report, "title", locale)}</p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {report.type}
                            <span aria-hidden="true" className="px-1.5">·</span>
                            {formatDateShort(report.created_at, locale)}
                          </p>
                        </div>
                        {report.file_url ? (
                          <a href={report.file_url} download className="btn-ghost btn-sm shrink-0">
                            {dict.reports.download}
                          </a>
                        ) : (
                          <span className="shrink-0 text-[11px] text-ink-muted">
                            {ar ? "غير متاح بعد" : "Not yet available"}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Campaigns */}
              {campaigns.length > 0 && (
                <div className="mt-12">
                  <div className="rule-label">
                    <span>{dict.projects.relatedCampaigns}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </div>
                  <ul className="mt-1">
                    {campaigns.map((campaign) => (
                      <li key={campaign.id} className="flex items-center justify-between gap-4 border-b border-rule py-4">
                        <div>
                          <Link href={`/${locale}/campaigns/${campaign.slug}`} className="text-small font-medium text-ink hover:text-brand-700 hover:underline">
                            {pick(campaign, "title", locale)}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {formatMoney(campaign.raised, "USD", locale)} · {dict.campaigns.raisedOf}{" "}
                            {formatMoney(campaign.target, "USD", locale)}
                          </p>
                        </div>
                        <StatusPill status={campaign.status} locale={locale} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4 lg:border-s lg:border-rule lg:ps-10">
              <div className="lg:sticky lg:top-24">
                <dl className="space-y-4 text-small">
                  <div className="border-t border-ink/20 pt-3">
                    <dt className="text-[11px] text-ink-muted">{dict.projects.timeline}</dt>
                    <dd className="mt-1 font-medium text-ink">
                      {formatDateShort(project.start_date, locale)} — {formatDateShort(project.end_date, locale)}
                    </dd>
                  </div>
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{dict.common.location}</dt>
                    <dd className="mt-1 font-medium text-ink">{project.location}</dd>
                  </div>
                  {project.sector_name_en && (
                    <div className="border-t border-rule pt-3">
                      <dt className="text-[11px] text-ink-muted">{dict.programs.sector}</dt>
                      <dd className="mt-1 font-medium text-ink">{pick(project, "sector_name", locale)}</dd>
                    </div>
                  )}
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{dict.common.status}</dt>
                    <dd className="mt-1"><StatusPill status={project.status} locale={locale} /></dd>
                  </div>
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{ar ? "آخر تحديث للسجل" : "Record last updated"}</dt>
                    <dd className="mt-1 text-ink-soft">{formatDate(project.updated_at, locale)}</dd>
                  </div>
                </dl>

                <div className="mt-8 border border-rule bg-paper p-5">
                  <p className="text-kicker font-semibold uppercase text-ink-muted">
                    {ar ? "تبرّع مُخصّص" : "Designated giving"}
                  </p>
                  <p className="mt-2 text-small leading-relaxed text-ink-soft">{dict.projects.supportBody}</p>
                  <Link href={`/${locale}/donate?project=${project.id}`} className="btn-secondary mt-4 w-full">
                    {dict.projects.donateButton}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}

function LedgerRow({
  label,
  value,
  note,
  verified,
  pending,
}: {
  label: string;
  value: string;
  note: string;
  verified?: boolean;
  pending?: boolean;
}) {
  return (
    <div className="border-t border-rule py-4 pe-6">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className="mt-1 tabular font-display text-h3 font-semibold leading-none text-ink">{value}</dd>
      <dd className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
        {note}
        {verified && <VerifyMark state="verified" />}
        {pending && <VerifyMark state="pending" />}
      </dd>
    </div>
  );
}
