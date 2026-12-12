import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { pick } from "@/lib/locales";
import { formatDate, formatMoney, formatNumber, daysLeft, percent } from "@/lib/money";
import { Pill, ProgressBar, VerifyMark } from "./ui";
import { ArrowRight } from "./icons";
import type { CampaignWithMeta } from "@/modules/campaigns/service";
import type { ProjectWithMeta } from "@/modules/projects/service";
import type { ArticleRow } from "@/lib/types";
import type { ProgramWithCount } from "@/modules/programs/service";

/*
 * Record components.
 *
 * Each list type has a different job, so each has a different shape:
 *  - Program → a bordered editorial row: sector, title, what it commits to.
 *  - Project → a photograph-led record with its budget figures exposed.
 *  - Campaign → a live appeal, with the funding meter given prominence.
 *  - Article → a dated entry in an archive, no card at all.
 *
 * StatusPill / statusLabel are shared with the dashboard, which reads records
 * in English only, so they stay locale-parameterised.
 */

const statusTones: Record<string, "success" | "warning" | "info" | "neutral" | "danger"> = {
  ACTIVE: "success", PLANNED: "info", ON_HOLD: "warning", COMPLETED: "neutral",
  ARCHIVED: "neutral", DRAFT: "neutral", PENDING: "warning", PUBLISHED: "success",
};

export function statusLabel(status: string, locale: Locale) {
  const map: Record<string, [string, string]> = {
    ACTIVE: ["Active", "نشط"], PLANNED: ["Planned", "مُخطَّط"], ON_HOLD: ["On hold", "معلَّق"],
    COMPLETED: ["Completed", "مكتمل"], ARCHIVED: ["Archived", "مؤرشف"], DRAFT: ["Draft", "مسودة"],
    PENDING: ["Pending", "قيد الانتظار"], PUBLISHED: ["Published", "منشور"],
    ASSESSED: ["Assessed", "تم التقييم"], ASSISTED: ["Assisted", "تمت المساعدة"],
    REGISTERED: ["Registered", "مسجَّل"], CLOSED: ["Closed", "مغلق"],
  };
  return map[status]?.[locale === "ar" ? 1 : 0] ?? status;
}

export function StatusPill({ status, locale }: { status: string; locale: Locale }) {
  return <Pill tone={statusTones[status] ?? "neutral"}>{statusLabel(status, locale)}</Pill>;
}

/* ------------------------------------------------------------------ *
 * Program — an editorial row, not a card.
 * ------------------------------------------------------------------ */
export function ProgramRow({
  program,
  locale,
  dict,
  index,
}: {
  program: ProgramWithCount;
  locale: Locale;
  dict: Dictionary;
  index?: number;
}) {
  const href = `/${locale}/programs/${program.slug}`;
  return (
    <article className="group relative grid gap-4 border-t border-rule py-7 sm:grid-cols-12 sm:gap-8">
      <div className="sm:col-span-3">
        <p className="tabular text-kicker font-semibold text-clay-400">
          {typeof index === "number" ? String(index + 1).padStart(2, "0") : null}
        </p>
        <p className="mt-1 text-micro font-semibold text-brand-600">
          {program.sector_name_en ? pick(program, "sector_name", locale) : dict.programs.sector}
        </p>
      </div>
      <div className="sm:col-span-7">
        <h3 className="h3">
          <Link href={href} className="hover:text-brand-700">
            {pick(program, "title", locale)}
          </Link>
        </h3>
        <p className="mt-2 max-w-prose text-small leading-relaxed text-ink-soft">
          {pick(program, "desc", locale)}
        </p>
      </div>
      <div className="flex items-end justify-between gap-4 sm:col-span-2 sm:flex-col sm:items-end sm:justify-start">
        <p className="text-micro text-ink-muted">
          <span className="tabular font-semibold text-ink">{formatNumber(program.project_count, locale)}</span>{" "}
          {dict.programs.projectCount}
        </p>
        <Link
          href={href}
          className="link-arrow mt-0 text-micro sm:mt-2"
          aria-label={`${dict.common.learnMore}: ${pick(program, "title", locale)}`}
        >
          {dict.common.learnMore}
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * Project — a photograph-led operational record.
 * ------------------------------------------------------------------ */
export function ProjectRecord({
  project,
  locale,
  dict,
  featured = false,
}: {
  project: ProjectWithMeta;
  locale: Locale;
  dict: Dictionary;
  featured?: boolean;
}) {
  const raised = percent(project.raised, project.budget);
  const href = `/${locale}/projects/${project.slug}`;
  const spentBasis = project.verified_spent
    ? `${dict.projects.spent}: ${formatMoney(project.spent, "USD", locale)}`
    : dict.common.unverified;

  return (
    <article
      className={cn(
        "group flex flex-col",
        featured ? "sm:flex-row sm:items-stretch sm:gap-8" : "gap-4",
      )}
    >
      <Link
        href={href}
        className={cn(
          "relative block shrink-0 overflow-hidden bg-sand",
          featured ? "aspect-[4/3] sm:aspect-auto sm:w-1/2" : "aspect-[16/10]",
        )}
        tabIndex={-1}
        aria-hidden="true"
      >
        {project.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.image_url}
            alt=""
            className="photo h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
            loading="lazy"
          />
        ) : (
          <span className="grid h-full w-full place-items-center bg-sand text-clay-400">
            <span className="font-display text-3xl" aria-hidden="true">—</span>
          </span>
        )}
      </Link>

      <div className={cn("flex flex-1 flex-col", featured && "sm:py-1")}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <StatusPill status={project.status} locale={locale} />
          <span className="text-micro text-ink-muted">{project.location}</span>
          {project.sector_name_en && (
            <>
              <span aria-hidden="true" className="text-rule">·</span>
              <span className="text-micro text-ink-muted">{pick(project, "sector_name", locale)}</span>
            </>
          )}
        </div>

        <h3 className={cn("mt-2", featured ? "h2 text-[1.5rem] sm:text-[1.75rem]" : "h3")}>
          <Link href={href} className="hover:text-brand-700">
            {pick(project, "title", locale)}
          </Link>
        </h3>
        <p className={cn("mt-2 text-small leading-relaxed text-ink-soft", featured ? "max-w-xl" : "line-clamp-3")}>
          {pick(project, "desc", locale)}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-3 text-micro">
            <span className="tabular font-semibold text-ink">
              {formatMoney(project.raised, "USD", locale)}
              <span className="ps-1 font-normal text-ink-muted">
                / {formatMoney(project.budget, "USD", locale)}
              </span>
            </span>
            <span className="tabular text-ink-muted">{raised}%</span>
          </div>
          <ProgressBar
            value={raised}
            className="mt-2"
            label={`${dict.projects.progress}: ${raised}% — ${pick(project, "title", locale)}`}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>{spentBasis}</span>
            <span className="tabular">
              {formatNumber(project.target_beneficiaries, locale)} {dict.impact.beneficiaries}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * Campaign — a live appeal with the funding meter as the central fact.
 * ------------------------------------------------------------------ */
export function CampaignRecord({
  campaign,
  locale,
  dict,
}: {
  campaign: CampaignWithMeta;
  locale: Locale;
  dict: Dictionary;
}) {
  const raised = percent(campaign.raised, campaign.target);
  const days = daysLeft(campaign.deadline);
  const active = campaign.status === "ACTIVE";
  const href = `/${locale}/campaigns/${campaign.slug}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink/5 bg-white shadow-[0_18px_50px_-38px_rgba(20,40,30,.38)] transition-shadow duration-300 hover:shadow-[0_24px_60px_-35px_rgba(20,40,30,.32)]">
      <Link href={href} className="relative block aspect-[16/9] overflow-hidden bg-[#F3E8D4]">
        {campaign.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={campaign.image_url} alt="" className="photo h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
        ) : (
          <span aria-hidden="true" className="campaign-art block h-full w-full" />
        )}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute bottom-3 start-3">
          <Pill tone={active ? "success" : "neutral"}>
            {active ? (locale === "ar" ? "حملة مفتوحة" : "Open appeal") : dict.campaigns.closed}
          </Pill>
        </span>
        {active && days !== null && (
          <span className="absolute bottom-3 end-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold text-ink">
            {days > 0 ? dict.common.daysLeft.replace("{{days}}", String(days)) : dict.campaigns.closed}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
      <h3 className="h3">
        <Link href={href} className="hover:text-brand-700">
          {pick(campaign, "title", locale)}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-small leading-relaxed text-ink-soft">
        {pick(campaign, "desc", locale)}
      </p>

      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="tabular font-display text-[1.5rem] font-semibold leading-none text-ink">
              {formatMoney(campaign.raised, "USD", locale)}
            </p>
            <p className="mt-1.5 text-[11px] text-ink-muted">
              {dict.campaigns.raisedOf} {formatMoney(campaign.target, "USD", locale)} · {raised}%
            </p>
          </div>
          <Link
            href={active ? `/${locale}/donate?campaign=${campaign.id}` : href}
            className={cn("btn-sm shrink-0", active ? "btn-primary" : "btn-secondary")}
          >
            {active ? dict.campaigns.donate : dict.common.learnMore}
          </Link>
        </div>
        <ProgressBar
          value={raised}
          className="mt-3"
          label={`${dict.campaigns.raisedOf} ${raised}% — ${pick(campaign, "title", locale)}`}
        />
      </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * Article — a dated archive entry. No card, no hover tile.
 * ------------------------------------------------------------------ */
export function ArticleEntry({
  article,
  locale,
  dict,
  withImage = true,
}: {
  article: ArticleRow;
  locale: Locale;
  dict: Dictionary;
  withImage?: boolean;
}) {
  const words = (locale === "ar" ? article.body_ar : article.body_en).split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 220));
  const href = `/${locale}/news/${article.slug}`;

  return (
    <article className="group grid gap-4 border-t border-rule py-6 sm:grid-cols-12 sm:gap-8">
      <div className="sm:col-span-3">
        <time dateTime={article.published_at ?? undefined} className="tabular block text-micro text-ink-muted">
          {formatDate(article.published_at, locale)}
        </time>
        <p className="mt-1 text-micro font-semibold text-brand-600">{article.category}</p>
      </div>
      <div className={cn(withImage && article.image_url ? "sm:col-span-6" : "sm:col-span-9")}>
        <h3 className="h4 font-semibold leading-snug">
          <Link href={href} className="hover:text-brand-700">
            {pick(article, "title", locale)}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-small leading-relaxed text-ink-soft">
          {pick(article, "excerpt", locale)}
        </p>
        <p className="mt-2 text-[11px] text-ink-muted">
          {minutes} {dict.news.minRead}
          <span aria-hidden="true" className="px-1.5">·</span>
          <Link href={href} className="link-quiet">
            {dict.common.readMore}
          </Link>
        </p>
      </div>
      {withImage && article.image_url && (
        <Link href={href} className="sm:col-span-3" tabIndex={-1} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.image_url}
            alt=""
            className="photo aspect-[3/2] w-full object-cover"
            loading="lazy"
          />
        </Link>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * Legacy aliases retained for existing call sites; all now render the new
 * record shapes above rather than a uniform card.
 * ------------------------------------------------------------------ */
export const ProgramCard = ProgramRow;
export const ProjectCard = ProjectRecord;
export const CampaignCard = CampaignRecord;
export const ArticleCard = ArticleEntry;

export { VerifyMark };
