import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { Container, Breadcrumb, ProgressBar, Pill } from "@/components/ui";
import { StatusPill, ProjectRecord } from "@/components/cards";
import { ArrowRight } from "@/components/icons";
import { getProgramBySlug } from "@/modules/programs/service";
import { listProjectsByProgram } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const program = await getProgramBySlug(params.slug);
  if (!program) return {};
  return { title: pick(program, "title", locale), description: pick(program, "desc", locale).slice(0, 160) };
}

export default async function ProgramDetailPage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const program = await getProgramBySlug(params.slug);
  if (!program) notFound();
  const projects = await listProjectsByProgram(program.id);

  // Objectives are stored as a single sentence list; split without losing the
  // Arabic full stop.
  const objectives = pick(program, "objectives", locale)
    .split(/(?<=[.۔])\s+|(?<=[؟!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const budget = projects.reduce((sum, p) => sum + p.budget, 0);
  const raised = projects.reduce((sum, p) => sum + p.raised, 0);
  const spendVerified = projects.every((p) => p.verified_spent === 1);
  const spent = projects.reduce((sum, p) => sum + p.spent, 0);
  const funded = percent(raised, budget);

  return (
    <>
      <header className="border-b border-rule bg-white">
        <Container className="pb-10 pt-8 sm:pb-14 sm:pt-10">
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { href: `/${locale}/programs`, label: dict.programs.title },
              { label: pick(program, "title", locale) },
            ]}
          />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={program.status} locale={locale} />
                {program.sector_name_en && <Pill tone="outline">{pick(program, "sector_name", locale)}</Pill>}
                <Pill tone="neutral">
                  {formatNumber(projects.length, locale)} {dict.programs.projectCount}
                </Pill>
              </div>
              <h1 className="h1 mt-5 text-[2rem] sm:text-[2.5rem]">{pick(program, "title", locale)}</h1>
              <p className="lede mt-5 max-w-2xl">{pick(program, "desc", locale)}</p>
            </div>

            {/* Aggregate funding for the whole programme. */}
            <aside className="lg:col-span-4 lg:border-s lg:border-rule lg:ps-10">
              <p className="text-kicker font-semibold uppercase text-ink-muted">
                {ar ? "التمويل المُجمّع" : "Aggregate funding"}
              </p>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <p className="tabular font-display text-[1.65rem] font-semibold leading-none text-ink">
                  {formatMoney(raised, "USD", locale)}
                </p>
                <span className="tabular text-micro text-ink-muted">
                  / {formatMoney(budget, "USD", locale)}
                </span>
              </div>
              <ProgressBar value={funded} className="mt-3" label={`${dict.projects.progress}: ${funded}%`} />
              <dl className="mt-5 space-y-2 border-t border-rule pt-4 text-small">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">{dict.projects.progress}</dt>
                  <dd className="tabular font-medium">{funded}%</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">{dict.projects.spent}</dt>
                  <dd className="tabular">
                    {spendVerified ? formatMoney(spent, "USD", locale) : <span className="text-ochre-600">{dict.common.unverified}</span>}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">{dict.programs.sector}</dt>
                  <dd className="font-medium">{pick(program, "sector_name", locale)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "المُحصّل مجموع تبرعات المشاريع المنشورة. ويُظهَر المُنفَق الموثّق فقط عند اعتماده لكل مشروع."
                  : "Raised is the sum of confirmed donations on published projects. Spend is shown only where it has been verified on every project."}
              </p>
            </aside>
          </div>
        </Container>
      </header>

      {/* Objectives: a numbered list with hanging rules. */}
      <section className="bg-paper">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">01</span>
                {dict.programs.detailObjectives}
              </p>
              <h2 className="h2 mt-5">{ar ? "ما يلتزم به البرنامج" : "What this programme commits to"}</h2>
              <p className="mt-4 text-small leading-relaxed text-ink-soft">
                {ar
                  ? "أهداف مُقرّة عند اعتماد البرنامج؛ تُقاس مقابل التقارير الربعية المنشورة في أرشيف التقارير."
                  : "Objectives fixed at programme approval, measured against the quarterly reporting held in the reports archive."}
              </p>
              <Link href={`/${locale}/reports`} className="link-arrow mt-6">
                {ar ? "تقارير البرنامج" : "Programme reporting"}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <ol className="border-t border-ink/20">
                {objectives.map((objective, i) => (
                  <li key={`${objective}-${i}`} className="grid grid-cols-[2.5rem_1fr] gap-4 border-b border-rule py-5">
                    <span className="tabular pt-0.5 text-kicker font-semibold text-clay-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p className="text-lede leading-relaxed text-ink">{objective}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">02</span>
                {dict.programs.relatedProjects}
              </p>
              <h2 className="h2 mt-4">{ar ? "المشاريع الميدانية" : "Field projects"}</h2>
            </div>
            <Link href={`/${locale}/projects`} className="link-arrow">
              {ar ? "سجل المشاريع كاملًا" : "Full project register"}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <p className="mt-8 border-t border-rule pt-6 text-small text-ink-muted">{dict.common.noResults}</p>
          ) : (
            <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2">
              {projects.map((project) => (
                <ProjectRecord key={project.id} project={project} locale={locale} dict={dict} />
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
