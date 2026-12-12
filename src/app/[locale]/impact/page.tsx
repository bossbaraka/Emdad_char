import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, Stat, ProgressBar, Pill, VerifyMark } from "@/components/ui";
import { statusLabel } from "@/components/cards";
import { impactSummary, transparencyTable } from "@/modules/reports/service";
import { listPublicReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.impact.title, description: dict.impact.subtitle };
}

/*
 * Impact and accountability.
 *
 * This page exists to answer three questions in order:
 *   1. What are the totals, and what exactly is each one computed from?
 *   2. Where did the money go, by sector and by project?
 *   3. What has been published to check it against?
 *
 * It therefore leads with a definition table rather than a band of large
 * numbers, then moves to charts that are readable without colour, and finally
 * to a full project ledger in which unverified spend is marked as such rather
 * than hidden.
 */
export default async function ImpactPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const summary = await impactSummary();
  const rows = await transparencyTable();
  const reports = await listPublicReports();
  const maxSector = Math.max(1, ...summary.bySector.map((s) => s.beneficiaries));

  const spendVerified = rows.filter((r) => r.verified_spent === 1);
  const spendPending = rows.filter((r) => r.verified_spent !== 1);
  const verificationRate = rows.length ? Math.round((spendVerified.length / rows.length) * 100) : 0;

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.impact }]} />}
        kicker={ar ? "المساءلة" : "Accountability"}
        title={dict.impact.title}
        lede={dict.impact.subtitle}
        meta={
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 text-micro">
            <div>
              <dt className="text-ink-muted">{ar ? "مشاريع منشورة" : "Published projects"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(summary.projects.total, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "إنفاق موثّق" : "Spend verified"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{verificationRate}%</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-ink-muted">{ar ? "وثائق منشورة" : "Published documents"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatNumber(reports.length, locale)}</dd>
            </div>
          </dl>
        }
      />

      {/* 01 — Definitions. This is the page's spine. */}
      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">01</span>
                {ar ? "تعريف الأرقام" : "Definitions"}
              </p>
              <h2 className="h2 mt-5">{ar ? "ما تعنيه كل خانة" : "What each figure means"}</h2>
              <p className="mt-4 text-small leading-relaxed text-ink-soft">{dict.impact.note}</p>
            </div>
            <div className="lg:col-span-8">
              <dl className="border-t border-ink/20">
                {[
                  {
                    label: dict.impact.totalRaised,
                    value: formatMoney(summary.projects.raised, "USD", locale),
                    definition: ar
                      ? "مجموع التبرعات المؤكدة ناقص الاستردادات، محسوبًا آليًا من سجلات الدفع."
                      : "Confirmed donations net of refunds, computed automatically from payment records.",
                    state: "verified" as const,
                  },
                  {
                    label: dict.impact.totalSpent,
                    value: formatMoney(summary.projects.verified_spent, "USD", locale),
                    definition: ar
                      ? "الإنفاق الذي اعتمده الفريق المالي مقابل الفواتير. لا يُدرَج أي إنفاق غير مطابَق."
                      : "Expenditure approved by the finance team against receipts. Unreconciled spend is excluded.",
                    state: "verified" as const,
                  },
                  {
                    label: dict.impact.beneficiaries,
                    value: formatNumber(summary.projects.target_beneficiaries, locale),
                    definition: ar
                      ? "عدد مستهدف للتخطيط مُقرّ عند اعتماد المشاريع، وليس عددًا محقّقًا."
                      : "A planning target fixed when projects are approved — not an achieved count.",
                    state: "pending" as const,
                  },
                  {
                    label: ar ? "أسر مسجّلة" : "Households registered",
                    value: formatNumber(summary.beneficiaries.total, locale),
                    definition: ar
                      ? "عدد سجلات الأسر في نظام التسجيل، ويُعرَض كإحصاء مجهول فقط."
                      : "Household records in the registration system, published only as an anonymous aggregate.",
                    state: "pending" as const,
                  },
                ].map((row) => (
                  <div key={row.label} className="grid gap-2 border-b border-rule py-5 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8">
                    <div>
                      <dt className="text-small font-semibold text-ink">{row.label}</dt>
                      <dd className="mt-1 max-w-xl text-[12px] leading-relaxed text-ink-muted">{row.definition}</dd>
                    </div>
                    <dd className="flex items-baseline gap-4 sm:justify-end">
                      <span className="tabular font-display text-h3 font-semibold text-ink">{row.value}</span>
                      <VerifyMark state={row.state} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      {/* 02 — Reach by sector. Horizontal measure bars, no colour coding. */}
      <section className="border-t border-rule bg-paper">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">02</span>
                {dict.impact.bySector}
              </p>
              <h2 className="h2 mt-5">{ar ? "التوزيع حسب القطاع" : "Distribution by sector"}</h2>
              <p className="mt-4 text-small leading-relaxed text-ink-soft">
                {ar
                  ? "طول الشريط يمثّل المستفيدين المستهدفين في المشاريع المنشورة ضمن كل قطاع. الأرقام مطبوعة دائمًا إلى جانب الشريط، فلا يُعتمد اللون أو الطول وحدهما."
                  : "Bar length shows targeted beneficiaries in published projects within each sector. Figures are always printed beside the bar, so neither colour nor length carries the meaning alone."}
              </p>
            </div>
            <div className="lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="table-editorial">
                  <caption className="sr-only">
                    {ar ? "المستفيدون والمشاريع حسب القطاع" : "Targeted beneficiaries and projects by sector"}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{dict.programs.sector}</th>
                      <th scope="col" className="num">{dict.nav.projects}</th>
                      <th scope="col" className="num">{dict.impact.beneficiaries}</th>
                      <th scope="col" className="w-1/3"><span className="sr-only">{ar ? "التمثيل النسبي" : "Relative scale"}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.bySector.map((sector) => (
                      <tr key={sector.slug}>
                        <td className="font-medium text-ink">{pick(sector, "name", locale)}</td>
                        <td className="num text-ink-soft">{formatNumber(sector.projects, locale)}</td>
                        <td className="num">{formatNumber(sector.beneficiaries, locale)}</td>
                        <td>
                          <ProgressBar
                            value={(sector.beneficiaries / maxSector) * 100}
                            label={`${pick(sector, "name", locale)}: ${sector.beneficiaries}`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 03 — Verification status. Honest about what is not yet audited. */}
      <section className="border-t border-rule bg-brand-800 text-white" data-surface="dark">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker text-sky-200">
                <span className="tabular border-e border-white/25 pe-2.5 me-0.5 text-white/45">03</span>
                {ar ? "حالة التحقق" : "Verification status"}
              </p>
              <h2 className="h2 mt-5 text-white">{ar ? "ما تم اعتماده وما لم يُعتمد بعد" : "What is verified, and what is not yet"}</h2>
              <p className="mt-4 max-w-md text-lede text-brand-100/80">
                {ar
                  ? "تُنشَر حالة الإنفاق لكل مشروع بصراحة: إما معتمد مقابل الفواتير أو بانتظار التحقق. لا تُدمَج الحالتان في رقم واحد."
                  : "Every project's expenditure state is published plainly: either approved against receipts, or awaiting verification. The two are never blended into one figure."}
              </p>
            </div>
            <div className="lg:col-span-7">
              <div className="grid gap-8 sm:grid-cols-2">
                <Stat
                  value={formatNumber(spendVerified.length, locale)}
                  label={ar ? "مشاريع مع إنفاق معتمد" : "Projects with verified spend"}
                  basis={ar ? "مطابَق مع الفواتير" : "reconciled to receipts"}
                  tone="dark"
                  size="lg"
                />
                <Stat
                  value={formatNumber(spendPending.length, locale)}
                  label={ar ? "مشاريع بانتظار التحقق" : "Projects awaiting verification"}
                  basis={ar ? "لا تُحتسب في إجمالي الإنفاق" : "excluded from the spend total"}
                  tone="dark"
                  size="lg"
                />
              </div>
              {spendPending.length > 0 && (
                <div className="mt-8 border border-white/20 p-5">
                  <p className="text-kicker font-semibold uppercase text-sky-200">
                    {ar ? "بانتظار اعتماد الفريق المالي" : "Awaiting finance approval"}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {spendPending.map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-4 border-t border-white/15 pt-2 text-small">
                        <span className="text-brand-100/85">{pick(row, "title", locale)}</span>
                        <span className="shrink-0 text-[11px] text-sky-200">{ar ? "غير معتمد" : "Not approved"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* 04 — The full ledger. */}
      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">04</span>
                {dict.impact.projectsTable}
              </p>
              <h2 className="h2 mt-4">{ar ? "سجل الشفافية لكل مشروع" : "Project-by-project record"}</h2>
            </div>
            <Link href={`/${locale}/reports`} className="link-arrow">
              {dict.nav.reports}
            </Link>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="table-editorial min-w-[860px]">
              <caption className="mb-3 text-start text-micro text-ink-muted">
                {ar
                  ? "الميزانية والمُحصّل والمُنفَق الموثّق والمستهدف لكل مشروع منشور."
                  : "Budget, raised, verified spend and beneficiary target for each published project."}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{dict.admin.colTitle}</th>
                  <th scope="col">{dict.programs.sector}</th>
                  <th scope="col" className="num">{dict.projects.budget}</th>
                  <th scope="col" className="num">{dict.projects.raised}</th>
                  <th scope="col" className="num">{dict.projects.spent}</th>
                  <th scope="col" className="num">{dict.projects.target}</th>
                  <th scope="col">{dict.common.status}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/${locale}/projects/${row.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                        {pick(row, "title", locale)}
                      </Link>
                      <div className="mt-1.5 max-w-[10rem]">
                        <ProgressBar
                          value={percent(row.raised, row.budget)}
                          label={`${pick(row, "title", locale)} — ${percent(row.raised, row.budget)}%`}
                        />
                      </div>
                    </td>
                    <td className="text-ink-muted">{pick(row, "sector_name", locale)}</td>
                    <td className="num text-ink-soft">{formatMoney(row.budget, "USD", locale)}</td>
                    <td className="num font-medium text-ink">{formatMoney(row.raised, "USD", locale)}</td>
                    <td className="num">
                      {row.verified_spent ? (
                        formatMoney(row.spent, "USD", locale)
                      ) : (
                        <span className="text-ochre-600">{ar ? "بانتظار التحقق" : "Awaiting"}</span>
                      )}
                    </td>
                    <td className="num text-ink-soft">{formatNumber(row.target_beneficiaries, locale)}</td>
                    <td><Pill tone={row.status === "ACTIVE" ? "success" : "neutral"}>{statusLabel(row.status, locale)}</Pill></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="border-t-2 border-ink/20 py-3 text-start text-kicker font-semibold uppercase text-ink">
                    {ar ? "الإجمالي" : "Totals"}
                  </th>
                  <td className="border-t-2 border-ink/20" />
                  <td className="num border-t-2 border-ink/20 pt-3 font-semibold">{formatMoney(summary.projects.budget, "USD", locale)}</td>
                  <td className="num border-t-2 border-ink/20 pt-3 font-semibold">{formatMoney(summary.projects.raised, "USD", locale)}</td>
                  <td className="num border-t-2 border-ink/20 pt-3 font-semibold">{formatMoney(summary.projects.verified_spent, "USD", locale)}</td>
                  <td className="num border-t-2 border-ink/20 pt-3 font-semibold">{formatNumber(summary.projects.target_beneficiaries, locale)}</td>
                  <td className="border-t-2 border-ink/20" />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-[11px] leading-relaxed text-ink-muted">
            {ar
              ? "إجمالي المُنفَق في السطر الختامي يجمع المشاريع الموثّقة فقط، ولا يحتسب المشاريع التي ما زال إنفاقها بانتظار الاعتماد."
              : "The spend total in the closing row sums verified projects only; it does not include projects whose expenditure is still awaiting approval."}
          </p>
        </Container>
      </section>
    </>
  );
}
