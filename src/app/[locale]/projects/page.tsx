import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState, Pill } from "@/components/ui";
import { ProjectCard } from "@/components/cards";
import { listPublishedProjects } from "@/modules/projects/service";
import { listSectors } from "@/modules/organization/service";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.projects.title, description: dict.projects.subtitle };
}

export default function ProjectsPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { sector?: string; status?: string };
}) {
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const sectors = listSectors();
  const sector = searchParams.sector && searchParams.sector !== "all" ? searchParams.sector : undefined;
  let projects = listPublishedProjects(sector);
  if (searchParams.status && searchParams.status !== "all") {
    projects = projects.filter((p) => p.status === searchParams.status);
  }

  const statuses = ["ACTIVE", "PLANNED", "COMPLETED"];

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.projects}</p>
          <h1 className="h1">{dict.projects.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.projects.subtitle}</p>
        </div>
      </header>

      <Section>
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <span className="me-1 text-xs font-semibold text-ink-muted">{dict.programs.sector}:</span>
          <Link
            href={`/${locale}/projects`}
            className={`pill ${!sector ? "bg-brand-600 text-white" : "bg-line/70 text-ink-soft hover:bg-line"}`}
          >
            {dict.admin.all}
          </Link>
          {sectors.map((s) => (
            <Link
              key={s.id}
              href={`/${locale}/projects?sector=${s.slug}`}
              className={`pill ${sector === s.slug ? "bg-brand-600 text-white" : "bg-line/70 text-ink-soft hover:bg-line"}`}
            >
              {pick(s, "name", locale)}
            </Link>
          ))}
        </div>
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <span className="me-1 text-xs font-semibold text-ink-muted">{dict.common.status}:</span>
          {statuses.map((status) => (
            <Link
              key={status}
              href={`/${locale}/projects?${sector ? `sector=${sector}&` : ""}status=${status}`}
              className={`pill ${
                searchParams.status === status ? "bg-brand-600 text-white" : "bg-line/70 text-ink-soft hover:bg-line"
              }`}
            >
              {status}
            </Link>
          ))}
        </div>

        {projects.length === 0 ? (
          <EmptyState>{dict.common.noResults}</EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} locale={locale} dict={dict} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
