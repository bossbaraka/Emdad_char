import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatDate, percent, daysLeft } from "@/lib/money";
import { Section, ProgressBar, Pill } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { ArrowRight, Shield } from "@/components/icons";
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

export default async function CampaignDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const campaign = getCampaignBySlug(params.slug);
  if (!campaign) notFound();
  const project = campaign.project_id ? getProjectById(campaign.project_id) : undefined;
  const funded = percent(campaign.raised, campaign.target);
  const days = daysLeft(campaign.deadline);
  const active = campaign.status === "ACTIVE";

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-16">
          <nav className="mb-6 text-xs text-ink-muted" aria-label="Breadcrumb">
            <Link href={`/${locale}/campaigns`} className="hover:underline">
              {dict.campaigns.title}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-soft">{pick(campaign, "title", locale)}</span>
          </nav>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <StatusPill status={campaign.status} locale={locale} />
            {project ? (
              <Link href={`/${locale}/projects/${project.slug}`} className="pill bg-brand-50 text-brand-700 hover:bg-brand-100">
                {pick(project, "title", locale)}
              </Link>
            ) : (
              <Pill tone="neutral">{dict.campaigns.general}</Pill>
            )}
          </div>
          <h1 className="h1 max-w-3xl">{pick(campaign, "title", locale)}</h1>
        </div>
      </header>

      {campaign.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={campaign.image_url} alt={pick(campaign, "title", locale)} className="h-64 w-full object-cover sm:h-96" />
      )}

      <Section tone="cream">
        <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="prose-body">
              <p>{pick(campaign, "desc", locale)}</p>
            </div>

            {project && (
              <div className="mt-10">
                <h2 className="h3 mb-4">{dict.projects.transparencyNote}</h2>
                <dl className="grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.raised}</dt>
                    <dd className="mt-1 font-display text-xl">{formatMoney(project.raised, "USD", locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.budget}</dt>
                    <dd className="mt-1 font-display text-xl">{formatMoney(project.budget, "USD", locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.spent}</dt>
                    <dd className="mt-1 font-display text-xl">
                      {project.verified_spent ? formatMoney(project.spent, "USD", locale) : dict.common.unverified}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.projects.target}</dt>
                    <dd className="mt-1 font-display text-xl">{project.target_beneficiaries.toLocaleString()}</dd>
                  </div>
                </dl>
              </div>
            )}

            <h2 className="h3 mt-10 mb-3">{dict.donate.allocationTitle}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{dict.donate.allocationBody}</p>
          </div>

          <aside>
            <div className="card sticky top-24 p-6">
              <div className="space-y-2">
                <ProgressBar value={funded} label={dict.projects.progress} />
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl">{formatMoney(campaign.raised, "USD", locale)}</span>
                  <span className="text-xs text-ink-muted">
                    {dict.campaigns.raisedOf} {formatMoney(campaign.target, "USD", locale)}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">{dict.common.percent.replace("{{value}}", String(funded))}</p>
              </div>

              <dl className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">{dict.campaigns.deadline}</dt>
                  <dd className="font-medium">{formatDate(campaign.deadline, locale)}</dd>
                </div>
                {days !== null && active && (
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">{dict.campaigns.deadline}</dt>
                    <dd className="font-medium">{dict.common.daysLeft.replace("{{days}}", String(days))}</dd>
                  </div>
                )}
              </dl>

              <Link
                href={`/${locale}/donate?campaign=${campaign.id}`}
                className={`mt-6 w-full ${active ? "btn-primary" : "btn-secondary"}`}
                aria-disabled={!active}
              >
                {active ? dict.campaigns.donate : dict.campaigns.closed}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-muted">
                <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                {dict.donate.subtitle}
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
