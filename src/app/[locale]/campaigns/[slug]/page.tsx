import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate, formatNumber, formatMoney, percent, daysLeft } from "@/lib/money";
import { Container, Breadcrumb, ProgressBar, Pill } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { ArrowRight } from "@/components/icons";
import { getCampaignBySlug } from "@/modules/campaigns/service";
import { getProjectById } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const campaign = getCampaignBySlug(params.slug);
  if (!campaign) return {};
  return { title: pick(campaign, "title", locale), description: pick(campaign, "desc", locale).slice(0, 160) };
}

/*
 * Appeal record.
 *
 * The appeal page puts the decision first: the amount, the unit it buys, the
 * deadline, and a single action — all in a panel that stays with the reader.
 * The body then explains what the money does and links to the project that will
 * account for it, so an appeal is never disconnected from its ledger.
 */
export default async function CampaignDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const campaign = getCampaignBySlug(params.slug);
  if (!campaign) notFound();
  const project = campaign.project_id ? getProjectById(campaign.project_id) : undefined;
  const funded = percent(campaign.raised, campaign.target);
  const days = daysLeft(campaign.deadline);
  const active = campaign.status === "ACTIVE";

  return (
    <>
      <header className="border-b border-rule bg-white">
        <Container className="pb-10 pt-8">
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { href: `/${locale}/campaigns`, label: dict.campaigns.title },
              { label: pick(campaign, "title", locale) },
            ]}
          />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={campaign.status} locale={locale} />
                {project ? (
                  <Link
                    href={`/${locale}/projects/${project.slug}`}
                    className="text-micro text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-600"
                  >
                    {pick(project, "title", locale)}
                  </Link>
                ) : (
                  <Pill tone="outline">{dict.campaigns.general}</Pill>
                )}
              </div>
              <h1 className="h1 mt-4 text-[1.9rem] sm:text-[2.4rem]">{pick(campaign, "title", locale)}</h1>
              <p className="mt-4 max-w-2xl text-lede text-ink-soft">{pick(campaign, "desc", locale)}</p>
            </div>

            {/* Decision panel. */}
            <aside className="lg:col-span-5">
              <div className="border border-ink/20 bg-paper p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="tabular font-display text-[1.9rem] font-semibold leading-none text-ink">
                    {formatMoney(campaign.raised, "USD", locale)}
                  </p>
                  <span className="tabular text-micro text-ink-muted">/ {formatMoney(campaign.target, "USD", locale)}</span>
                </div>
                <ProgressBar value={funded} className="mt-3" label={`${dict.campaigns.raisedOf} ${funded}%`} />
                <p className="mt-2 text-[11px] text-ink-muted">
                  {dict.common.percent.replace("{{value}}", String(funded))}
                  {days !== null && active && (
                    <>
                      <span aria-hidden="true" className="px-1.5">·</span>
                      {dict.common.daysLeft.replace("{{days}}", String(days))}
                    </>
                  )}
                </p>

                <dl className="mt-5 space-y-2 border-t border-rule pt-4 text-small">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-muted">{dict.campaigns.deadline}</dt>
                    <dd className="font-medium">{formatDate(campaign.deadline, locale)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-muted">{ar ? "الوحدة" : "Unit"}</dt>
                    <dd className="font-medium">{ar ? "١٢٠ دولارًا / حقيبة مأوى" : "$120 / shelter kit"}</dd>
                  </div>
                </dl>

                {active ? (
                  <Link href={`/${locale}/donate?campaign=${campaign.id}`} className="btn-primary mt-5 w-full">
                    {dict.campaigns.donate}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                ) : (
                  <p className="mt-5 border border-rule px-3 py-2 text-center text-micro text-ink-muted" role="status">
                    {dict.campaigns.closed}
                  </p>
                )}
                <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">{dict.donate.subtitle}</p>
              </div>
            </aside>
          </div>
        </Container>
      </header>

      {campaign.image_url && (
        <div className="border-b border-rule bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.image_url}
            alt={
              ar
                ? "صورة موثّقة المصدر توضّح سياق العمل الإنساني في غزة."
                : "A credited documentary photograph illustrating the humanitarian context in Gaza."
            }
            className="photo mx-auto max-h-[440px] w-full max-w-wide object-cover"
          />
        </div>
      )}

      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              <div className="rule-label">
                <span>{ar ? "ماذا يموّل النداء" : "What the appeal funds"}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </div>
              <div className="prose-body mt-4">
                <p>{pick(campaign, "desc", locale)}</p>
              </div>

              {project && (
                <div className="mt-10">
                  <div className="rule-label">
                    <span>{ar ? "الحساب المرتبط" : "Linked ledger"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </div>
                  <dl className="mt-1 grid gap-0 sm:grid-cols-2">
                    {[
                      { t: dict.projects.budget, v: formatMoney(project.budget, "USD", locale) },
                      { t: dict.projects.raised, v: formatMoney(project.raised, "USD", locale) },
                      {
                        t: dict.projects.spent,
                        v: project.verified_spent ? formatMoney(project.spent, "USD", locale) : dict.common.unverified,
                      },
                      { t: dict.projects.target, v: formatNumber(project.target_beneficiaries, locale) },
                    ].map((row) => (
                      <div key={row.t} className="border-t border-rule py-4 pe-6">
                        <dt className="text-[11px] text-ink-muted">{row.t}</dt>
                        <dd className="mt-1 tabular text-h4 font-semibold text-ink">{row.v}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link href={`/${locale}/projects/${project.slug}`} className="link-arrow mt-4">
                    {ar ? "بطاقة المشروع كاملة" : "Full project record"}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 lg:border-s lg:border-rule lg:ps-10">
              <div className="rule-label">
                <span>{dict.donate.allocationTitle}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </div>
              <p className="mt-4 text-small leading-relaxed text-ink-soft">{dict.donate.allocationBody}</p>
              <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">{dict.donate.taxNote}</p>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
