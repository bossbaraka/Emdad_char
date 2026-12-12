import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatNumber } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, EmptyState } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { listPublishedPrograms } from "@/modules/programs/service";
import { listPublishedProjects } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.programs.title, description: dict.programs.subtitle };
}

/*
 * Programmes index.
 *
 * Presented as a register: a single ruled table that a reader can scan down,
 * with each programme's sector, status, project count and aggregate funding on
 * the same horizontal line. Below it sit short programme summaries, so the page
 * serves both the scanning reader and the reading one.
 */
export default async function ProgramsPage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const programs = await listPublishedPrograms();
  const projects = await listPublishedProjects();

  return (
    <>
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { label: dict.nav.programs },
            ]}
          />
        }
        kicker={ar ? "المحفظة" : "Portfolio"}
        title={dict.programs.title}
        lede={dict.programs.subtitle}
      />

      <section className="bg-white">
        <Container className="section-pad">
          {programs.length === 0 ? (
            <EmptyState title={ar ? "لا برامج منشورة" : "No programmes published"}>
              {ar ? "لم يُنشر أي برنامج بعد." : "No programme has been published yet."}
            </EmptyState>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="table-editorial min-w-[720px]">
                  <caption className="mb-3 text-start text-micro text-ink-muted">
                    {ar
                      ? "البرامج المنشورة مع القطاع والحالة وعدد المشاريع والمبالغ المُحصّلة."
                      : "Published programmes with sector, status, linked projects and funding to date."}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className="w-8">№</th>
                      <th scope="col">{ar ? "البرنامج" : "Programme"}</th>
                      <th scope="col">{dict.programs.sector}</th>
                      <th scope="col">{dict.common.status}</th>
                      <th scope="col" className="num">{dict.nav.projects}</th>
                      <th scope="col" className="num">{ar ? "المُحصّل" : "Raised"}</th>
                      <th scope="col" className="w-24"><span className="sr-only">{ar ? "التفاصيل" : "Details"}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {programs.map((program, i) => {
                      const linked = projects.filter((p) => p.program_id === program.id);
                      const raised = linked.reduce((sum, p) => sum + p.raised, 0);
                      return (
                        <tr key={program.id}>
                          <td className="tabular text-clay-400">{String(i + 1).padStart(2, "0")}</td>
                          <td>
                            <Link
                              href={`/${locale}/programs/${program.slug}`}
                              className="font-display text-h4 font-semibold text-ink hover:text-brand-700 hover:underline"
                            >
                              {pick(program, "title", locale)}
                            </Link>
                            <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-muted">
                              {pick(program, "desc", locale).slice(0, 130)}
                              {pick(program, "desc", locale).length > 130 ? "…" : ""}
                            </p>
                          </td>
                          <td className="text-ink-soft">{pick(program, "sector_name", locale)}</td>
                          <td><StatusPill status={program.status} locale={locale} /></td>
                          <td className="num">{formatNumber(linked.length, locale)}</td>
                          <td className="num text-ink-soft">{raised ? formatMoney(raised, "USD", locale) : "—"}</td>
                          <td className="text-end">
                            <Link href={`/${locale}/programs/${program.slug}`} className="link text-micro">
                              {dict.common.learnMore}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 max-w-2xl text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "المبالغ المُحصّلة هي مجموع ما حُصّل في المشاريع المرتبطة بكل برنامج، محسوبًا من التبرعات المؤكدة."
                  : "Raised totals are the sum of confirmed donations on each programme's linked projects."}
              </p>
            </>
          )}
        </Container>
      </section>

      {/* Programme summaries: two columns of prose, not cards. */}
      <section className="border-t border-rule bg-paper">
        <Container className="section-pad">
          <div className="rule-label">
            <span>{ar ? "ملخصات البرامج" : "Programme summaries"}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
          </div>
          <div className="mt-8 grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {programs.map((program) => (
              <article key={program.id}>
                <p className="text-kicker font-semibold uppercase text-brand-600">
                  {pick(program, "sector_name", locale)}
                </p>
                <h2 className="h3 mt-2">
                  <Link href={`/${locale}/programs/${program.slug}`} className="hover:text-brand-700">
                    {pick(program, "title", locale)}
                  </Link>
                </h2>
                <p className="mt-2 text-small leading-relaxed text-ink-soft">
                  {pick(program, "desc", locale)}
                </p>
              </article>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
