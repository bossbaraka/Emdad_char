import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, SectionHeader } from "@/components/ui";
import { ProjectCard } from "@/components/cards";
import { getProgramBySlug } from "@/modules/programs/service";
import { listProjectsByProgram } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const program = getProgramBySlug(params.slug);
  if (!program) return {};
  return { title: pick(program, "title", locale), description: pick(program, "desc", locale).slice(0, 160) };
}

export default async function ProgramDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const program = getProgramBySlug(params.slug);
  if (!program) notFound();
  const projects = listProjectsByProgram(program.id);
  const objectives = pick(program, "objectives", locale)
    .split(". ")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <nav className="mb-6 text-xs text-ink-muted" aria-label="Breadcrumb">
            <Link href={`/${locale}/programs`} className="hover:underline">
              {dict.programs.title}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-soft">{pick(program, "title", locale)}</span>
          </nav>
          <p className="eyebrow mb-3">{pick(program, "sector_name", locale) || dict.programs.sector}</p>
          <h1 className="h1 max-w-3xl">{pick(program, "title", locale)}</h1>
          <p className="lede mt-5 max-w-2xl">{pick(program, "desc", locale)}</p>
        </div>
      </header>

      <Section tone="cream">
        <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
          <div>
            <h2 className="h3 mb-4">{dict.programs.detailObjectives}</h2>
            <ul className="space-y-3">
              {objectives.map((objective) => (
                <li key={objective} className="flex gap-3 text-sm leading-relaxed text-ink-soft">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  {objective}
                </li>
              ))}
            </ul>
          </div>
          <aside className="card h-fit p-6">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.programs.sector}</dt>
                <dd className="mt-1 font-medium">{pick(program, "sector_name", locale)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{dict.nav.projects}</dt>
                <dd className="mt-1 font-medium">{program.project_count}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </Section>

      <Section tone="white">
        <SectionHeader title={dict.programs.relatedProjects} />
        {projects.length === 0 ? (
          <p className="text-sm text-ink-muted">{dict.common.noResults}</p>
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
