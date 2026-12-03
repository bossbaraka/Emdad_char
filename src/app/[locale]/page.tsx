import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { pick } from "@/lib/locales";
import { getDictionary, t } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { Section, SectionHeader, LinkButton, Stat, ProgressBar } from "@/components/ui";
import { ArrowRight, Heart, Shield, Globe } from "@/components/icons";
import { CampaignCard, ArticleCard, ProgramCard } from "@/components/cards";
import { listActiveCampaigns } from "@/modules/campaigns/service";
import { listPublishedPrograms } from "@/modules/programs/service";
import { listPublishedArticles } from "@/modules/content/service";
import { impactSummary } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export default function HomePage({ params }: { params: { locale: string } }) {
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const campaigns = listActiveCampaigns(3);
  const programs = listPublishedPrograms().slice(0, 4);
  const articles = listPublishedArticles().slice(0, 3);
  const impact = impactSummary();

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1800&q=60"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/85 to-brand-900/55" />
        </div>
        <div className="container-page relative py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <p className="eyebrow mb-4 text-brand-200">{dict.home.eyebrow}</p>
            <h1 className="h1 text-white">{dict.home.heroTitle}</h1>
            <p className="lede mt-6 max-w-xl text-brand-100/85">{dict.home.heroSub}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={`/${locale}/donate`} className="btn bg-white text-brand-800 hover:bg-brand-50">
                <Heart className="h-4 w-4" />
                {dict.home.heroCta}
              </Link>
              <Link
                href={`/${locale}/programs`}
                className="btn border border-white/30 text-white hover:bg-white/10"
              >
                {dict.home.heroSecondary}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-8 border-t border-white/15 pt-8 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-brand-100/70">{dict.impact.totalRaised}</dt>
              <dd className="font-display text-2xl tracking-tight">{formatMoney(impact.projects.raised, "USD", locale)}</dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">{dict.impact.beneficiaries}</dt>
              <dd className="font-display text-2xl tracking-tight">
                {formatNumber(impact.projects.target_beneficiaries, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">{dict.impact.activeProjects}</dt>
              <dd className="font-display text-2xl tracking-tight">{formatNumber(impact.projects.active, locale)}</dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">{dict.admin.programs}</dt>
              <dd className="font-display text-2xl tracking-tight">{formatNumber(programs.length, locale)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Trust */}
      <Section tone="white" className="py-12 sm:py-14">
        <div className="grid gap-8 sm:grid-cols-3">
          {[
            { icon: Shield, title: dict.home.trust1Title, body: dict.home.trust1Body },
            { icon: Heart, title: dict.home.trust2Title, body: dict.home.trust2Body },
            { icon: Globe, title: dict.home.trust3Title, body: dict.home.trust3Body },
          ].map((item) => (
            <div key={item.title} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <item.icon />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Programs */}
      <Section>
        <SectionHeader
          eyebrow={dict.nav.programs}
          title={dict.home.programsTitle}
          body={dict.home.programsSub}
          action={<LinkButton href={`/${locale}/programs`} variant="secondary">{dict.common.viewAll}</LinkButton>}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {programs.map((program) => (
            <ProgramCard key={program.id} program={program} locale={locale} dict={dict} />
          ))}
        </div>
      </Section>

      {/* Campaigns */}
      <Section tone="white">
        <SectionHeader
          eyebrow={dict.nav.campaigns}
          title={dict.home.campaignsTitle}
          body={dict.home.campaignsSub}
          action={<LinkButton href={`/${locale}/campaigns`} variant="secondary">{dict.common.viewAll}</LinkButton>}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} locale={locale} dict={dict} />
          ))}
        </div>
      </Section>

      {/* Impact strip */}
      <Section tone="brand">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="eyebrow mb-3 text-brand-200">{dict.impact.title}</p>
            <h2 className="h2 text-white">{dict.home.statsTitle}</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100/80">{dict.home.statsSub}</p>
            <Link href={`/${locale}/impact`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline">
              {dict.common.learnMore}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-8">
            <Stat value={formatMoney(impact.projects.raised, "USD", locale)} label={dict.impact.totalRaised} />
            <Stat
              value={formatMoney(impact.projects.verified_spent, "USD", locale)}
              label={dict.impact.totalSpent}
              hint={dict.common.verifyNote}
            />
            <Stat value={formatNumber(impact.projects.target_beneficiaries, locale)} label={dict.impact.beneficiaries} />
            <Stat value={formatNumber(impact.projects.total, locale)} label={dict.nav.projects} />
          </dl>
        </div>
      </Section>

      {/* News */}
      <Section>
        <SectionHeader
          eyebrow={dict.nav.news}
          title={dict.home.newsTitle}
          body={dict.home.newsSub}
          action={<LinkButton href={`/${locale}/news`} variant="secondary">{dict.common.viewAll}</LinkButton>}
        />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} locale={locale} dict={dict} />
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section tone="sand" className="py-16">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="h2">{dict.home.ctaTitle}</h2>
            <p className="lede mt-4">{dict.home.ctaBody}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href={`/${locale}/donate`}>{dict.home.ctaButton}</LinkButton>
            <LinkButton href={`/${locale}/contact`} variant="secondary">{dict.nav.contact}</LinkButton>
          </div>
        </div>
      </Section>
    </>
  );
}
