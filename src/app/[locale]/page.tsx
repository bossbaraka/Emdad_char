import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { pick } from "@/lib/locales";
import { getDictionary, t } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import {
  Section,
  SectionHeader,
  LinkButton,
  Stat,
  ProgressBar,
} from "@/components/ui";
import { LogoMark } from "@/components/logo";
import { ArrowRight, Heart, Shield, Globe } from "@/components/icons";
import { CampaignCard, ArticleCard, ProgramCard } from "@/components/cards";
import { CardRail, HeroCarousel, type HeroSlide } from "@/components/carousel";
import { Reveal, ScrollHint } from "@/components/motion";
import { listActiveCampaigns } from "@/modules/campaigns/service";
import { listPublishedPrograms } from "@/modules/programs/service";
import { listPublishedArticles } from "@/modules/content/service";
import { impactSummary } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const campaigns = listActiveCampaigns(3);
  const programs = listPublishedPrograms().slice(0, 4);
  const articles = listPublishedArticles().slice(0, 3);
  const impact = impactSummary();

  // The carousel leads with the most urgent live campaign, then the newest
  // programme, then the latest article. Each slide links to a real record; if a
  // section has no published content the slide is simply omitted.
  const slideCandidates: Array<HeroSlide | null> = [
    campaigns[0]
      ? {
          id: "campaign",
          image:
            campaigns[0].image_url ??
            "/media/gaza/displacement-khan-younis.jpg",
          eyebrow: dict.nav.campaigns,
          title: pick(campaigns[0], "title", locale),
          body: pick(campaigns[0], "desc", locale),
          href: `/${locale}/campaigns/${campaigns[0].slug}`,
          cta: dict.home.heroCta,
          alt: pick(campaigns[0], "title", locale),
        }
      : null,
    programs[0]
      ? {
          id: "program",
          image: "/media/gaza/food-access-rubble.jpg",
          eyebrow: dict.nav.programs,
          title: pick(programs[0], "title", locale),
          body: pick(programs[0], "desc", locale),
          href: `/${locale}/programs/${programs[0].slug}`,
          cta: dict.common.learnMore,
          alt: pick(programs[0], "title", locale),
        }
      : null,
    articles[0]
      ? {
          id: "article",
          image: articles[0].image_url,
          eyebrow: dict.nav.news,
          title: pick(articles[0], "title", locale),
          body: pick(articles[0], "excerpt", locale),
          href: `/${locale}/news/${articles[0].slug}`,
          cta: dict.common.readMore,
          alt: pick(articles[0], "title", locale),
        }
      : null,
  ];
  const slides: HeroSlide[] = slideCandidates.filter(
    (slide): slide is HeroSlide => Boolean(slide),
  );

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand-800 text-white">
        {/* Fallback backdrop; slides that carry their own image sit on top. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/gaza/displacement-khan-younis.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900 via-brand-900/80 to-brand-800/50" />
        <div className="container-page relative py-20 sm:py-24 lg:py-28">
          <div className="max-w-2xl">
            {/* Identity-sheet lockup: mark, Arabic wordmark, Latin signature. */}
            <div className="mb-8 flex items-center gap-3.5">
              <LogoMark size="lg" tone="white" />
              <div className="leading-tight">
                <p
                  className="font-display text-lg font-bold text-white"
                  lang="ar"
                  dir="rtl"
                >
                  {dict.org.shortName}
                </p>
                <p className="font-latin text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-100/80">
                  {dict.org.nameLatin}
                </p>
              </div>
            </div>
            <p className="eyebrow mb-4 text-brand-200">{dict.home.eyebrow}</p>
            <h1 className="h1 text-white">{dict.home.heroTitle}</h1>
            <p className="lede mt-6 max-w-xl text-brand-100/85">
              {dict.home.heroSub}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href={`/${locale}/donate`}
                className="btn bg-white text-brand-800 hover:bg-brand-50"
              >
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

            {slides.length > 0 && (
              <div className="mt-12 max-w-xl">
                <HeroCarousel slides={slides} locale={locale} />
              </div>
            )}

            <ScrollHint label={dict.common.scrollHint} href="#programmes" />
          </div>

          <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-8 border-t border-white/15 pt-8 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-brand-100/70">
                {dict.impact.totalRaised}
              </dt>
              <dd className="font-display text-2xl tracking-tight">
                {formatMoney(impact.projects.raised, "USD", locale)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">
                {dict.impact.beneficiaries}
              </dt>
              <dd className="font-display text-2xl tracking-tight">
                {formatNumber(impact.projects.target_beneficiaries, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">
                {dict.impact.activeProjects}
              </dt>
              <dd className="font-display text-2xl tracking-tight">
                {formatNumber(impact.projects.active, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-brand-100/70">
                {dict.admin.programs}
              </dt>
              <dd className="font-display text-2xl tracking-tight">
                {formatNumber(programs.length, locale)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Trust */}
      <Section tone="white" className="py-12 sm:py-14">
        <div className="grid gap-8 sm:grid-cols-3">
          {[
            {
              icon: Shield,
              title: dict.home.trust1Title,
              body: dict.home.trust1Body,
            },
            {
              icon: Heart,
              title: dict.home.trust2Title,
              body: dict.home.trust2Body,
            },
            {
              icon: Globe,
              title: dict.home.trust3Title,
              body: dict.home.trust3Body,
            },
          ].map((item, i) => (
            <Reveal key={item.title} delay={i * 90} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <item.icon />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {item.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Programs */}
      <Section id="programmes">
        <SectionHeader
          eyebrow={dict.nav.programs}
          title={dict.home.programsTitle}
          body={dict.home.programsSub}
          action={
            <LinkButton href={`/${locale}/programs`} variant="secondary">
              {dict.common.viewAll}
            </LinkButton>
          }
        />
        <CardRail
          labels={{
            prev: dict.common.carouselPrev,
            next: dict.common.carouselNext,
          }}
          className="lg:grid lg:grid-cols-4 lg:overflow-visible"
        >
          {programs.map((program, i) => (
            <Reveal
              key={program.id}
              delay={i * 80}
              className="min-w-[78%] snap-start sm:min-w-[46%] lg:min-w-0"
            >
              <ProgramCard program={program} locale={locale} dict={dict} />
            </Reveal>
          ))}
        </CardRail>
      </Section>

      {/* Campaigns */}
      <Section tone="white">
        <SectionHeader
          eyebrow={dict.nav.campaigns}
          title={dict.home.campaignsTitle}
          body={dict.home.campaignsSub}
          action={
            <LinkButton href={`/${locale}/campaigns`} variant="secondary">
              {dict.common.viewAll}
            </LinkButton>
          }
        />
        <CardRail
          labels={{
            prev: dict.common.carouselPrev,
            next: dict.common.carouselNext,
          }}
          className="sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible"
        >
          {campaigns.map((campaign, i) => (
            <Reveal
              key={campaign.id}
              delay={i * 90}
              className="min-w-[85%] snap-start sm:min-w-0"
            >
              <CampaignCard campaign={campaign} locale={locale} dict={dict} />
            </Reveal>
          ))}
        </CardRail>
      </Section>

      {/* Impact strip */}
      <Section tone="brand">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow mb-3 text-brand-200">{dict.impact.title}</p>
            <h2 className="h2 text-white">{dict.home.statsTitle}</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100/80">
              {dict.home.statsSub}
            </p>
            <Link
              href={`/${locale}/impact`}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline"
            >
              {dict.common.learnMore}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </Reveal>
          <dl className="grid grid-cols-2 gap-8">
            <Stat
              value={formatMoney(impact.projects.raised, "USD", locale)}
              label={dict.impact.totalRaised}
            />
            <Stat
              value={formatMoney(impact.projects.verified_spent, "USD", locale)}
              label={dict.impact.totalSpent}
              hint={dict.common.verifyNote}
            />
            <Stat
              value={formatNumber(impact.projects.target_beneficiaries, locale)}
              label={dict.impact.beneficiaries}
            />
            <Stat
              value={formatNumber(impact.projects.total, locale)}
              label={dict.nav.projects}
            />
          </dl>
        </div>
      </Section>

      {/* News */}
      <Section>
        <SectionHeader
          eyebrow={dict.nav.news}
          title={dict.home.newsTitle}
          body={dict.home.newsSub}
          action={
            <LinkButton href={`/${locale}/news`} variant="secondary">
              {dict.common.viewAll}
            </LinkButton>
          }
        />
        <CardRail
          labels={{
            prev: dict.common.carouselPrev,
            next: dict.common.carouselNext,
          }}
          className="sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible"
        >
          {articles.map((article, i) => (
            <Reveal
              key={article.id}
              delay={i * 90}
              className="min-w-[85%] snap-start sm:min-w-0"
            >
              <ArticleCard article={article} locale={locale} dict={dict} />
            </Reveal>
          ))}
        </CardRail>
      </Section>

      {/* CTA */}
      <Section tone="sand" className="py-16">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="h2">{dict.home.ctaTitle}</h2>
            <p className="lede mt-4">{dict.home.ctaBody}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href={`/${locale}/donate`}>
              {dict.home.ctaButton}
            </LinkButton>
            <LinkButton href={`/${locale}/contact`} variant="secondary">
              {dict.nav.contact}
            </LinkButton>
          </div>
        </div>
      </Section>
    </>
  );
}
