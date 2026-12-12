import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, ProgressBar, EmptyState } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { listPublishedProjects } from "@/modules/projects/service";
import { listSectors } from "@/modules/organization/service";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.projects.title, description: dict.projects.subtitle };
}

/*
 * Project register.
 *
 * A portfolio of operations reads best as a list a reader can work down, not as
 * a grid of equal tiles: the photograph is the exception (one featured record,
 * chosen because it actually carries an image), and every other project is a
 * ruled row with its four financial facts aligned in columns.
 *
 * Filters are links, so state lives in the URL and the page remains shareable
 * and keyboard-operable with no JavaScript.
 */
export default async function ProjectsPage({
  params: pendingParams,
  searchParams: pendingSearchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ sector?: string; status?: string }>;
}) {
  const params = await pendingParams;
  const searchParams = await pendingSearchParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";

  const sectors = await listSectors();
  const sector = searchParams.sector && searchParams.sector !== "all" ? searchParams.sector : undefined;
  const status = searchParams.status && searchParams.status !== "all" ? searchParams.status : undefined;

  let projects = listPublishedProjects(sector);
  if (status) projects = projects.filter((p) => p.status === status);

  const statuses: Array<{ key: string; label: string }> = [
    { key: "ACTIVE", label: ar ? "نشط" : "Active" },
    { key: "PLANNED", label: ar ? "مُخطَّط" : "Planned" },
    { key: "COMPLETED", label: ar ? "مكتمل" : "Completed" },
  ];

  const featured = projects.find((p) => p.image_url);
  const rest = projects.filter((p) => p.id !== featured?.id);

  const filterHref = (next: { sector?: string; status?: string }) => {
    const query = new URLSearchParams();
    const s = next.sector ?? sector;
    const st = next.status ?? status;
    if (s) query.set("sector", s);
    if (st) query.set("status", st);
    const qs = query.toString();
    return `/${locale}/projects${qs ? `?${qs}` : ""}`;
  };

  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0);
  const totalRaised = projects.reduce((sum, p) => sum + p.raised, 0);
  const totalTarget = projects.reduce((sum, p) => sum + p.target_beneficiaries, 0);

  return (
    <>
      <PageHeader
        breadcrumb={
          <Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.projects }]} />
        }
        kicker={ar ? "سجل العمليات" : "Operations register"}
        title={dict.projects.title}
        lede={dict.projects.subtitle}
        meta={
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 text-micro sm:grid-cols-4 lg:grid-cols-2">
            <div>
              <dt className="text-ink-muted">{ar ? "المشاريع" : "Projects"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(projects.length, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "الميزانية" : "Budget"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatMoney(totalBudget, "USD", locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "المُحصّل" : "Raised"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatMoney(totalRaised, "USD", locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "المستهدف" : "Target"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(totalTarget, locale)}</dd>
            </div>
          </dl>
        }
      />

      {/* Filter bar: a single ruled strip, not a row of pills. */}
      <div className="sticky top-[68px] z-20 border-b border-rule bg-paper/95 backdrop-blur">
        <Container className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
            <span className="me-2 text-kicker font-semibold uppercase text-ink-muted">
              {dict.programs.sector}
            </span>
            <FilterLink href={filterHref({ sector: "all" })} active={!sector}>
              {ar ? "الكل" : "All"}
            </FilterLink>
            {sectors.map((s) => (
              <FilterLink key={s.id} href={filterHref({ sector: s.slug })} active={sector === s.slug}>
                {pick(s, "name", locale)}
              </FilterLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
            <span className="me-2 text-kicker font-semibold uppercase text-ink-muted">{dict.common.status}</span>
            <FilterLink href={filterHref({ status: "all" })} active={!status}>
              {ar ? "الكل" : "All"}
            </FilterLink>
            {statuses.map((s) => (
              <FilterLink key={s.key} href={filterHref({ status: s.key })} active={status === s.key}>
                {s.label}
              </FilterLink>
            ))}
          </div>
        </Container>
      </div>

      <section className="bg-white">
        <Container className="section-pad">
          {projects.length === 0 ? (
            <EmptyState title={ar ? "لا مشاريع مطابقة" : "No matching projects"}>
              {ar ? "جرّب تغيير القطاع أو الحالة." : "Try a different sector or status."}
            </EmptyState>
          ) : (
            <>
              {featured && (
                <FeaturedProject project={featured} locale={locale} dict={dict} />
              )}

              <div className="mt-14">
                <div className="rule-label">
                  <span>{ar ? "بقية المشاريع" : "All projects"}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  <span className="tabular normal-case tracking-normal text-ink-muted">
                    {formatNumber(rest.length, locale)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="table-editorial mt-1">
                    <caption className="sr-only">
                      {ar ? "المشاريع المنشورة بميزانياتها ومبالغها المحصّلة" : "Published projects with budgets, raised totals and targets"}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{ar ? "المشروع والقطاع" : "Project and sector"}</th>
                        <th scope="col">{dict.common.status}</th>
                        <th scope="col" className="num">{dict.projects.budget}</th>
                        <th scope="col" className="num">{dict.projects.raised}</th>
                        <th scope="col" className="num hidden sm:table-cell">{dict.projects.target}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rest.map((project) => {
                        const funded = percent(project.raised, project.budget);
                        return (
                          <tr key={project.id}>
                            <td>
                              <Link
                                href={`/${locale}/projects/${project.slug}`}
                                className="font-medium text-ink hover:text-brand-700 hover:underline"
                              >
                                {pick(project, "title", locale)}
                              </Link>
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {project.sector_name_en ? pick(project, "sector_name", locale) : "—"}
                                <span aria-hidden="true" className="px-1.5">·</span>
                                {project.location}
                              </p>
                              <div className="mt-2 max-w-[16rem]">
                                <ProgressBar value={funded} label={`${pick(project, "title", locale)} — ${funded}%`} />
                              </div>
                            </td>
                            <td><StatusPill status={project.status} locale={locale} /></td>
                            <td className="num text-ink-soft">{formatMoney(project.budget, "USD", locale)}</td>
                            <td className="num">
                              <span className="font-medium text-ink">{formatMoney(project.raised, "USD", locale)}</span>
                              <span className="ms-2 text-[11px] text-ink-muted">{funded}%</span>
                            </td>
                            <td className="num hidden text-ink-soft sm:table-cell">
                              {formatNumber(project.target_beneficiaries, locale)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="mt-6 max-w-3xl border-t border-rule pt-4 text-[11px] leading-relaxed text-ink-muted">
                {dict.projects.transparencyNote}
              </p>
            </>
          )}
        </Container>
      </section>
    </>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-card px-2.5 py-1 text-micro transition-colors",
        active
          ? "bg-brand-800 font-semibold text-white"
          : "text-ink-soft hover:bg-sand hover:text-brand-700",
      )}
    >
      {children}
    </Link>
  );
}

function FeaturedProject({
  project,
  locale,
  dict,
}: {
  project: ReturnType<typeof listPublishedProjects>[number];
  locale: "ar" | "en";
  dict: ReturnType<typeof getDictionary>;
}) {
  const ar = locale === "ar";
  const funded = percent(project.raised, project.budget);
  const href = `/${locale}/projects/${project.slug}`;

  return (
    <article className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <Link href={href} className="group block overflow-hidden bg-sand lg:col-span-7" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.image_url ?? ""}
          alt=""
          className="photo aspect-[16/10] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
        />
      </Link>
      <div className="lg:col-span-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={project.status} locale={locale} />
          <span className="text-micro text-ink-muted">{project.location}</span>
        </div>
        <h2 className="h2 mt-3">
          <Link href={href} className="hover:text-brand-700">{pick(project, "title", locale)}</Link>
        </h2>
        <p className="mt-3 text-small leading-relaxed text-ink-soft">{pick(project, "desc", locale)}</p>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="tabular font-display text-[1.5rem] font-semibold leading-none text-ink">
              {formatMoney(project.raised, "USD", locale)}
            </p>
            <p className="tabular text-micro text-ink-muted">/ {formatMoney(project.budget, "USD", locale)}</p>
          </div>
          <ProgressBar value={funded} className="mt-3" label={`${dict.projects.progress}: ${funded}%`} />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/${locale}/donate?project=${project.id}`} className="btn-primary btn-sm">
            {dict.projects.donateButton}
          </Link>
          <Link href={href} className="btn-ghost btn-sm">
            {ar ? "بطاقة المشروع" : "Project record"}
          </Link>
        </div>
      </div>
    </article>
  );
}
