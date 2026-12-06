import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { pick } from "@/lib/locales";
import { formatDate, formatMoney, formatNumber, daysLeft, percent } from "@/lib/money";
import { Pill, ProgressBar } from "./ui";
import { ArrowRight } from "./icons";
import type { CampaignWithMeta } from "@/modules/campaigns/service";
import type { ProjectWithMeta } from "@/modules/projects/service";
import type { ArticleRow } from "@/lib/types";
import type { ProgramWithCount } from "@/modules/programs/service";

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

export function ProjectCard({
  project,
  locale,
  dict,
}: {
  project: ProjectWithMeta;
  locale: Locale;
  dict: Dictionary;
}) {
  const raised = percent(project.raised, project.budget);
  return (
    <article className="card hover-lift group flex flex-col overflow-hidden">
      <Link href={`/${locale}/projects/${project.slug}`} className="block aspect-[16/10] overflow-hidden bg-brand-50">
        {project.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.image_url}
            alt={pick(project, "title", locale)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-brand-100 to-brand-50" />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2">
          <StatusPill status={project.status} locale={locale} />
          {project.sector_name_en && (
            <span className="text-[11px] font-medium text-ink-muted">{pick(project, "sector_name", locale)}</span>
          )}
        </div>
        <h3 className="h3 mb-2">
          <Link href={`/${locale}/projects/${project.slug}`} className="hover:text-brand-700">
            {pick(project, "title", locale)}
          </Link>
        </h3>
        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-ink-muted">{pick(project, "desc", locale)}</p>
        <div className="mt-auto space-y-2">
          <ProgressBar value={raised} label={`${dict.projects.progress}: ${raised}%`} />
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-ink">{formatMoney(project.raised, "USD", locale)}</span>
            <span className="text-ink-muted">
              {dict.campaigns.raisedOf} {formatMoney(project.budget, "USD", locale)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CampaignCard({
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
  return (
    <article className="card hover-lift group flex flex-col overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden bg-brand-100">
        {campaign.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={campaign.image_url}
            alt={pick(campaign, "title", locale)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-700 to-brand-500">
            <span className="font-display text-2xl text-white/90">{dict.campaigns.general}</span>
          </div>
        )}
        {active && days !== null && (
          <span className="absolute top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink start-3">
            {days > 0 ? dict.common.daysLeft.replace("{{days}}", String(days)) : dict.campaigns.closed}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="h3 mb-2">
          <Link href={`/${locale}/campaigns/${campaign.slug}`} className="hover:text-brand-700">
            {pick(campaign, "title", locale)}
          </Link>
        </h3>
        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-ink-muted">{pick(campaign, "desc", locale)}</p>
        <div className="mt-auto space-y-2.5">
          <ProgressBar value={raised} label={`${dict.common.percent.replace("{{value}}", String(raised))}`} />
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-ink">{formatMoney(campaign.raised, "USD", locale)}</span>
            <span className="text-ink-muted">
              {dict.campaigns.raisedOf} {formatMoney(campaign.target, "USD", locale)}
            </span>
          </div>
          <Link
            href={`/${locale}/donate?campaign=${campaign.id}`}
            className={cn("btn-sm w-full", active ? "btn-primary" : "btn-secondary")}
          >
            {active ? dict.campaigns.donate : dict.campaigns.closed}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ArticleCard({ article, locale, dict }: { article: ArticleRow; locale: Locale; dict: Dictionary }) {
  const words = (locale === "ar" ? article.body_ar : article.body_en).split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return (
    <article className="group flex flex-col">
      <Link href={`/${locale}/news/${article.slug}`} className="mb-4 block aspect-[16/10] overflow-hidden rounded-xl2 bg-brand-50">
        {article.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image_url}
            alt={pick(article, "title", locale)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-sky-200 to-line" />
        )}
      </Link>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-600">
        <span>{article.category}</span>
        <span className="text-line">•</span>
        <span className="font-medium normal-case tracking-normal text-ink-muted">
          {formatDate(article.published_at, locale)} · {minutes} {dict.news.minRead}
        </span>
      </div>
      <h3 className="h3 mt-2">
        <Link href={`/${locale}/news/${article.slug}`} className="hover:text-brand-700">
          {pick(article, "title", locale)}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">{pick(article, "excerpt", locale)}</p>
    </article>
  );
}

export function ProgramCard({ program, locale, dict }: { program: ProgramWithCount; locale: Locale; dict: Dictionary }) {
  return (
    <article className="card hover-lift flex flex-col p-6">
      <p className="eyebrow mb-3">{program.sector_name_en ? pick(program, "sector_name", locale) : dict.programs.sector}</p>
      <h3 className="h3 mb-2">
        <Link href={`/${locale}/programs/${program.slug}`} className="hover:text-brand-700">
          {pick(program, "title", locale)}
        </Link>
      </h3>
      <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">{pick(program, "desc", locale)}</p>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span className="text-xs font-medium text-ink-muted">
          {formatNumber(program.project_count, locale)} {dict.programs.relatedProjects}
        </span>
        <Link
          href={`/${locale}/programs/${program.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
        >
          {dict.common.learnMore}
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>
    </article>
  );
}
