import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, formatNumber, percent } from "@/lib/money";
import { SectionIntro, ProgressBar, Stat, Container } from "@/components/ui";
import { ProgramRow, ArticleEntry, CampaignRecord } from "@/components/cards";
import { Reveal } from "@/components/motion";
import { Spotlight } from "@/components/creative-effects";
import { ArrowRight } from "@/components/icons";
import { listActiveCampaigns } from "@/modules/campaigns/service";
import { listPublishedPrograms } from "@/modules/programs/service";
import { listPublishedArticles } from "@/modules/content/service";
import { listPublishedProjects, type ProjectWithMeta } from "@/modules/projects/service";
import { impactSummary } from "@/modules/reports/service";
import { listPublicReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

/*
 * Homepage.
 *
 * This is a front page, not a landing page. It is built on an asymmetric
 * editorial grid:
 *
 *   hero        — a full-bleed documentary photograph with the statement
 *                 written on a solid briefing panel, not centred over a scrim;
 *   overview    — what the organisation does, in prose, beside a numbered list
 *                 of its programmes;
 *   programmes  — ruled rows, because a programme is a commitment, not a tile;
 *   operations  — a portfolio row: one featured operation with photography,
 *                 the rest as a financial ledger with no cards at all;
 *   accountability — the figures with their basis stated underneath;
 *   transparency — published documents listed like a records office;
 *   updates     — a dated archive column;
 *   support     — one costed unit, one action.
 *
 * Every section has a different structure on purpose. The only repeating device
 * is the hairline rule and the two-digit section index.
 */
export default async function HomePage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";

  const campaigns = await listActiveCampaigns(3);
  const programs = await listPublishedPrograms();
  const articles = (await listPublishedArticles()).slice(0, 4);
  const projects = await listPublishedProjects();
  const impact = await impactSummary();
  const reports = (await listPublicReports()).slice(0, 4);

  const leadCampaign = campaigns[0];
  const featuredProject = projects.find((p) => p.image_url) ?? projects[0];
  const otherProjects = projects.filter((p) => p.id !== featuredProject?.id).slice(0, 4);

  const leadRaised = leadCampaign ? percent(leadCampaign.raised, leadCampaign.target) : 0;

  return (
    <>
      {/* ================================ HERO ================================ */}
      <section className="home-hero relative isolate overflow-hidden bg-[#F8F5EE] text-ink">
        <Spotlight />
        <div aria-hidden="true" className="hero-orb hero-orb-sun" />
        <div aria-hidden="true" className="hero-orb hero-orb-mint" />
        <div className="relative mx-auto max-w-content px-5 pb-12 pt-5 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
          <div className="mb-7 flex items-center justify-between gap-4 border-b border-ink/10 pb-4">
            <p className="kicker !text-brand-700">
              <span className="inline-block h-2 w-2 rounded-full bg-[#27B978]" />
              {ar ? "إغاثة بكرامة، وأثر يُوثّق" : "Relief with dignity. Impact you can trace."}
            </p>
            <span className="hidden rounded-full border border-ink/10 bg-white/70 px-3 py-1 text-[11px] font-medium text-ink-soft sm:inline-flex">
              {ar ? "مؤسسة إمداد الخير" : "Emdad Al-Khair Foundation"}
            </span>
          </div>
          <div className="relative grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Photography: a real, credited documentary image, cropped tall. */}
          <div className="relative h-[48vh] min-h-[340px] lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:h-[min(68vh,700px)] lg:min-h-[570px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/gaza/displacement-khan-younis.jpg"
              alt={
                ar
                  ? "أب من غزة وأطفاله على طريق النزوح وقد حُمّلت متعلقات الأسرة على عربة صغيرة."
                  : "A father from Gaza and his children travel a displacement road, the family's belongings loaded onto a small trailer."
              }
              className="photo hero-photo absolute inset-0 h-full w-full object-cover"
            />
            <span aria-hidden="true" className="absolute -end-3 top-10 h-16 w-16 rounded-full border-[10px] border-[#F1B84B]/80 sm:end-3 sm:h-20 sm:w-20" />
            <span aria-hidden="true" className="absolute -start-3 bottom-20 h-4 w-4 rounded-full bg-[#27B978] ring-8 ring-white/60" />
            <figure className="absolute end-3 top-8 z-10 w-[34%] max-w-[210px] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_18px_45px_-20px_rgba(12,30,24,.45)] sm:end-8 sm:top-12 sm:rounded-3xl sm:border-[6px]">
              {/* Existing, independently credited field photograph; no synthetic or stock imagery. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/gaza/food-access-rubble.jpg"
                alt={ar ? "طفلة في غزة تسير وسط الأنقاض حاملة وعاءً." : "A girl in Gaza walks among damaged buildings carrying a container."}
                className="aspect-[4/5] w-full object-cover"
                loading="eager"
              />
              <figcaption className="px-2 py-1 text-center text-[9px] font-medium text-ink-muted sm:text-[10px]">
                {ar ? "غزة · توثيق ميداني" : "Gaza · Field photograph"}
              </figcaption>
            </figure>
            <p className="absolute inset-x-4 bottom-4 w-fit rounded-full bg-white/90 px-3 py-1.5 text-[10px] leading-snug text-ink sm:inset-x-8 sm:text-[11px]">
              {ar ? "غزة، ٢٠٢٥ · صورة موثّقة المصدر" : "Gaza, 2025 · Credited documentary photograph"}
              <span aria-hidden="true" className="px-1.5">·</span>
              <Link href={`/${locale}/image-credits`} className="font-semibold underline decoration-ink/30 underline-offset-2 hover:text-brand-700">
                {ar ? "المصدر والترخيص" : "Source and licence"}
              </Link>
            </p>
          </div>

          {/* Briefing panel. */}
          <div className="relative z-10 flex flex-col justify-between px-1 pb-4 pt-2 sm:px-4 lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:py-8">
            <div>
              <p className="kicker text-brand-700">
                <span className="tabular border-e border-ink/15 pe-2.5 me-0.5 text-clay-500">
                  {ar ? "غزة" : "GAZA"}
                </span>
                {ar ? "استجابة إنسانية مستمرة" : "Continuous humanitarian response"}
              </p>

              <h1 className="mt-6 max-w-[12ch] font-display text-[2.65rem] font-semibold leading-[1.03] tracking-[-0.045em] text-ink sm:text-[3.6rem] lg:text-[3.8rem] xl:text-[4.5rem]">
                {dict.home.heroTitle}
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg">
                {dict.home.heroSub}
              </p>
            </div>

            <div className="mt-10">
              {/* Live appeal: the operating fact, stated as a record. */}
              {leadCampaign && (
                <div className="mt-8 rounded-2xl border border-ink/10 bg-white/75 p-4 shadow-[0_14px_45px_-32px_rgba(20,40,30,.35)] sm:p-5">
                  <p className="text-kicker font-semibold uppercase text-brand-700">
                    {ar ? "حملة مفتوحة الآن" : "Open appeal"}
                  </p>
                  <p className="mt-2 font-display text-h4 font-semibold text-ink">
                    <Link href={`/${locale}/campaigns/${leadCampaign.slug}`} className="hover:underline">
                      {pick(leadCampaign, "title", locale)}
                    </Link>
                  </p>
                  <div className="mt-3 flex items-baseline justify-between gap-3 text-micro text-ink-muted">
                    <span className="tabular font-semibold text-ink">
                      {formatMoney(leadCampaign.raised, "USD", locale)}
                      <span className="ps-1 font-normal text-ink-muted">
                        / {formatMoney(leadCampaign.target, "USD", locale)}
                      </span>
                    </span>
                    <span className="tabular">{leadRaised}%</span>
                  </div>
                  <ProgressBar
                    value={leadRaised}
                    className="mt-2"
                    label={`${pick(leadCampaign, "title", locale)} — ${leadRaised}%`}
                  />
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={`/${locale}/donate`} className="btn-primary">
                  {dict.home.heroCta}
                </Link>
                <Link href={`/${locale}/programs`} className="btn-secondary">
                  {dict.home.heroSecondary}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        </div>
        {/* Four figures, on one rule, with their basis. */}
        <div className="border-t border-ink/10">
          <Container>
            <dl className="grid grid-cols-2 lg:grid-cols-4">
              {[
                {
                  value: formatMoney(impact.projects.raised, "USD", locale),
                  label: dict.impact.totalRaised,
                  basis: ar ? "من تبرعات مؤكدة" : "from confirmed donations",
                },
                {
                  value: formatMoney(impact.projects.verified_spent, "USD", locale),
                  label: dict.impact.totalSpent,
                  basis: ar ? "موثّق مقابل الفواتير" : "reconciled to receipts",
                },
                {
                  value: formatNumber(impact.projects.target_beneficiaries, locale),
                  label: dict.impact.beneficiaries,
                  basis: ar ? "إجمالي المستهدف عبر المشاريع" : "summed across published projects",
                },
                {
                  value: formatNumber(impact.projects.active, locale),
                  label: dict.impact.activeProjects,
                  basis: ar ? `من ${formatNumber(impact.projects.total, locale)} مشروعًا` : `of ${formatNumber(impact.projects.total, locale)} projects`,
                },
              ].map((item, i) => (
                <div
                  key={item.label}
                  className={[
                    "px-0 py-6 sm:px-6",
                    i > 0 ? "border-ink/10 lg:border-s" : "",
                    i === 1 ? "border-s border-ink/10 ps-5" : "",
                    i === 3 ? "border-s border-ink/10 ps-5" : "",
                  ].join(" ")}
                >
                  <Stat value={item.value} label={item.label} basis={item.basis} />
                </div>
              ))}
            </dl>
          </Container>
        </div>
      </section>

      {/* ============================= OVERVIEW ============================= */}
      <section className="bg-paper">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">01</span>
                {ar ? "من نحن" : "The organisation"}
              </p>
              <h2 className="h2 mt-5">{dict.about.title}</h2>
              <p className="mt-4 text-lede text-ink-soft">{dict.about.subtitle}</p>
              <Link href={`/${locale}/about`} className="link-arrow mt-6">
                {ar ? "المهمة والحوكمة" : "Mission and governance"}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <p className="text-lede leading-relaxed text-ink">
                {dict.org.mission}
              </p>
              <p className="mt-4 max-w-2xl text-small leading-relaxed text-ink-soft">
                {dict.about.areasBody}
              </p>

              {/* Sectors are facts about where money goes, so they are a ledger. */}
              <div className="mt-8">
                <div className="rule-label">
                  <span>{ar ? "القطاعات العاملة" : "Operating sectors"}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                </div>
                <dl className="mt-0">
                  {impact.bySector.map((sector) => {
                    const max = Math.max(1, ...impact.bySector.map((s) => s.beneficiaries));
                    return (
                      <div
                        key={sector.slug}
                        className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-rule py-3 sm:grid-cols-[minmax(10rem,14rem)_1fr_auto]"
                      >
                        <dt className="text-small font-medium text-ink">{pick(sector, "name", locale)}</dt>
                        <div className="col-span-2 order-3 sm:order-none sm:col-span-1">
                          <div className="h-[3px] w-full bg-sand">
                            <div
                              className="h-full bg-brand-600"
                              style={{ width: `${Math.round((sector.beneficiaries / max) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <dd className="tabular text-end text-micro text-ink-muted">
                          {formatNumber(sector.projects, locale)} {dict.nav.projects}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================ PROGRAMMES ============================ */}
      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <SectionIntro
            index="02"
            label={dict.nav.programs}
            title={dict.home.programsTitle}
            body={dict.home.programsSub}
            action={
              <Link href={`/${locale}/programs`} className="link-arrow">
                {dict.common.viewAll}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            }
          />
          <div className="mt-10">
            {programs.map((program, i) => (
              <Reveal key={program.id} delay={Math.min(i, 5) * 50}>
                <ProgramRow program={program} locale={locale} dict={dict} index={i} />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* ============================ OPERATIONS ============================ */}
      <section className="border-t border-rule bg-paper">
        <Container className="section-pad">
          <SectionIntro
            index="03"
            label={ar ? "العمليات" : "Operations"}
            title={ar ? "المشاريع الجارية" : "Current operations"}
            body={
              ar
                ? "لكل مشروع ميزانية منشورة وعدد مستفيدين مستهدف، ولا يظهر الإنفاق إلا بعد مطابقته مع الفواتير."
                : "Each project carries a published budget and a beneficiary target. Expenditure appears only once it has been reconciled against receipts."
            }
            action={
              <Link href={`/${locale}/projects`} className="link-arrow">
                {ar ? "سجل المشاريع" : "Project register"}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            }
          />

          {featuredProject && (
            <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Featured operation: photography earns its place here. */}
              <div className="lg:col-span-7">
                <Reveal>
                  <FeaturedOperation project={featuredProject} locale={locale} dict={dict} />
                </Reveal>
              </div>

              {/* The rest: a financial ledger. No images, no tiles. */}
              <div className="lg:col-span-5">
                <div className="rule-label">
                  <span>{ar ? "بقية المحفظة" : "Rest of the portfolio"}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                </div>
                <div className="overflow-x-auto">
                  <table className="table-editorial mt-1">
                    <caption className="sr-only">
                      {ar ? "المشاريع الأخرى والمبالغ المُحصّلة" : "Other published projects and amounts raised"}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{ar ? "المشروع" : "Project"}</th>
                        <th scope="col" className="num">{ar ? "المُحصّل" : "Raised"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {otherProjects.map((project) => (
                        <tr key={project.id}>
                          <td>
                            <Link href={`/${locale}/projects/${project.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                              {pick(project, "title", locale)}
                            </Link>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {project.location}
                              <span aria-hidden="true" className="px-1.5">·</span>
                              {percent(project.raised, project.budget)}%
                            </p>
                          </td>
                          <td className="num text-ink-soft">
                            {formatMoney(project.raised, "USD", locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                  {ar
                    ? "المبالغ محسوبة من التبرعات المؤكدة فقط."
                    : "Amounts are computed from confirmed donations only."}
                </p>
              </div>
            </div>
          )}
        </Container>
      </section>

      {/* =========================== ACCOUNTABILITY =========================== */}
      <section className="border-t border-rule bg-brand-800 text-white" data-surface="dark">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker text-sky-200">
                <span className="tabular border-e border-white/25 pe-2.5 me-0.5 text-white/45">04</span>
                {dict.impact.title}
              </p>
              <h2 className="h2 mt-5 text-white">{dict.home.statsTitle}</h2>
              <p className="mt-4 max-w-md text-lede text-brand-100/80">{dict.impact.note}</p>
              <Link href={`/${locale}/impact`} className="btn-on-dark mt-8">
                {ar ? "الأثر والمساءلة" : "Impact and accountability"}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                {[
                  {
                    v: formatMoney(impact.projects.budget, "USD", locale),
                    l: ar ? "إجمالي الميزانيات المعتمدة" : "Approved budgets",
                    b: ar ? "ميزانيات مُقرّة عند اعتماد المشروع" : "set at project approval",
                  },
                  {
                    v: formatMoney(impact.projects.raised, "USD", locale),
                    l: ar ? "المُحصّل" : "Raised",
                    b: ar ? "محسوب من سجلات الدفع المؤكدة" : "computed from confirmed payments",
                  },
                  {
                    v: formatMoney(impact.projects.verified_spent, "USD", locale),
                    l: ar ? "المُنفَق الموثّق" : "Verified spend",
                    b: ar ? "مُطابَق مع الفواتير من الفريق المالي" : "reconciled to receipts by finance",
                  },
                  {
                    v: formatNumber(impact.beneficiaries.total, locale),
                    l: ar ? "أسر مسجّلة" : "Households registered",
                    b: ar ? "تظهر إحصاءات مجهولة فقط" : "anonymous aggregates only",
                  },
                ].map((item) => (
                  <Stat key={item.l} value={item.v} label={item.l} basis={item.b} tone="dark" size="lg" />
                ))}
              </div>

              {/* How the numbers are produced — stated, not implied. */}
              <div className="mt-10 border border-white/20 p-5">
                <p className="text-kicker font-semibold uppercase text-sky-200">
                  {ar ? "كيف تُحسَب هذه الأرقام" : "How these figures are produced"}
                </p>
                <dl className="mt-4 space-y-3 text-small">
                  {[
                    {
                      t: ar ? "المُحصّل" : "Raised",
                      d: ar
                        ? "يُجمَع تلقائيًا من التبرعات بحالة «ناجحة»، ويُطرَح منه أي استرداد. لا يمكن تعديله يدويًا."
                        : "Summed automatically from donations in a succeeded state, net of any refund. It cannot be edited by hand.",
                    },
                    {
                      t: ar ? "المُنفَق" : "Spend",
                      d: ar
                        ? "يُعرض المنفَق فقط بعد اعتماد الفريق المالي له مقابل الفواتير؛ وقبل ذلك يظهر «بانتظار التحقق»."
                        : "Shown only after the finance team has approved it against receipts; until then it reads “awaiting verification”.",
                    },
                    {
                      t: ar ? "المستفيدون" : "Beneficiaries",
                      d: ar
                        ? "عدد مستهدف يُخطَّط له عند الاعتماد، وليس نتيجة محقّقة، ويُعرَض دائمًا بهذه الصفة."
                        : "A planned target set at approval, not an achieved result, and always labelled as such.",
                    },
                  ].map((row) => (
                    <div key={row.t} className="border-t border-white/15 pt-3">
                      <dt className="font-semibold text-white">{row.t}</dt>
                      <dd className="mt-1 text-brand-100/75">{row.d}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================ TRANSPARENCY ============================ */}
      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">05</span>
                {ar ? "الشفافية" : "Transparency"}
              </p>
              <h2 className="h2 mt-5">{ar ? "الوثائق المنشورة" : "Published documents"}</h2>
              <p className="mt-4 max-w-sm text-small leading-relaxed text-ink-soft">
                {ar
                  ? "تُنشر البيانات المالية والمراجعات وتقارير البرامج في أرشيف واحد، ويُبيَّن لكل وثيقة تاريخها ونوعها."
                  : "Financial statements, audits and programme reporting sit in one archive, each with its type and date stated."}
              </p>
              <Link href={`/${locale}/reports`} className="link-arrow mt-6">
                {ar ? "أرشيف التقارير" : "Reports archive"}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <ul className="border-t border-ink/20">
                {reports.map((report) => (
                  <li key={report.id} className="border-b border-rule">
                    <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <div className="min-w-0">
                        <p className="font-display text-h4 font-semibold text-ink">
                          {pick(report, "title", locale)}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {report.type}
                          {report.project_title_en && (
                            <>
                              <span aria-hidden="true" className="px-1.5">·</span>
                              {pick(report, "project_title", locale)}
                            </>
                          )}
                        </p>
                      </div>
                      {report.file_url ? (
                        <a href={report.file_url} download className="btn-ghost btn-sm shrink-0">
                          {dict.reports.download}
                        </a>
                      ) : (
                        <span className="shrink-0 text-[11px] text-ink-muted">
                          {ar ? "الوثيقة غير متاحة بعد" : "Document not yet available"}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "الوثائق التي لم تُنشر بعد لا تظهر هنا؛ وتظهر بحالة «غير متاحة» بدلًا من رابط وهمي."
                  : "Documents that are not yet published do not appear here; they are marked unavailable rather than linked to a placeholder."}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================== CAMPAIGNS ============================== */}
      {campaigns.length > 1 && (
        <section className="border-t border-rule bg-paper">
          <Container className="section-pad">
            <SectionIntro
              index="06"
              label={dict.nav.campaigns}
              title={dict.home.campaignsTitle}
              body={dict.home.campaignsSub}
              action={
                <Link href={`/${locale}/campaigns`} className="link-arrow">
                  {dict.common.viewAll}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              }
            />
            <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((campaign, i) => (
                <Reveal key={campaign.id} delay={Math.min(i, 2) * 60}>
                  <CampaignRecord campaign={campaign} locale={locale} dict={dict} />
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* ================================ UPDATES ============================== */}
      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <SectionIntro
            index="07"
            label={dict.nav.news}
            title={dict.home.newsTitle}
            body={dict.home.newsSub}
            action={
              <Link href={`/${locale}/news`} className="link-arrow">
                {ar ? "أرشيف الأخبار" : "News archive"}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            }
          />
          <div className="mt-8">
            {articles.map((article, i) => (
              <Reveal key={article.id} delay={Math.min(i, 3) * 40}>
                <ArticleEntry article={article} locale={locale} dict={dict} withImage={i === 0} />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* ================================ SUPPORT ============================== */}
      <section className="border-t border-rule bg-sand">
        <Container className="py-14 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-7">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">08</span>
                {ar ? "ادعم" : "Support"}
              </p>
              <h2 className="h2 mt-5">{dict.home.ctaTitle}</h2>
              <p className="mt-4 max-w-xl text-lede text-ink-soft">{dict.home.ctaBody}</p>
            </div>
            <div className="lg:col-span-5 lg:justify-self-end">
              <div className="border border-ink/20 bg-paper p-6">
                <p className="text-kicker font-semibold uppercase text-ink-muted">
                  {ar ? "وحدة مُسعّرة" : "One costed unit"}
                </p>
                <p className="mt-2 tabular font-display text-[2rem] font-semibold leading-none text-ink">
                  $120
                </p>
                <p className="mt-2 text-small leading-relaxed text-ink-soft">
                  {ar
                    ? "حقيبة مأوى لأسرة من خمسة أفراد: بطانيتان حراريتان، مشمع عازل ٤×٦ أمتار، مرتبتان، وملابس شتوية، مع الحبال والأوتاد."
                    : "One shelter kit for a family of five: two thermal blankets, a 4×6 m waterproof tarpaulin, two mattresses and winter clothing, with rope and pegs."}
                </p>
                <Link href={`/${locale}/donate`} className="btn-primary mt-5 w-full">
                  {dict.home.ctaButton}
                </Link>
                <Link href={`/${locale}/contact`} className="btn-quiet mt-2 w-full justify-center">
                  {ar ? "التواصل مع الفريق" : "Talk to the team"}
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

/* The featured operation: photograph plus the four figures that matter. */
function FeaturedOperation({
  project,
  locale,
  dict,
}: {
  project: ProjectWithMeta;
  locale: "ar" | "en";
  dict: ReturnType<typeof getDictionary>;
}) {
  const ar = locale === "ar";
  const raised = percent(project.raised, project.budget);
  const href = `/${locale}/projects/${project.slug}`;

  return (
    <article>
      <Link href={href} className="group block overflow-hidden bg-sand" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.image_url ?? "/media/gaza/food-access-rubble.jpg"}
          alt=""
          className="photo aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
        />
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-micro text-ink-muted">
        <span className="text-brand-600">{pick(project, "sector_name", locale)}</span>
        <span aria-hidden="true" className="text-rule">·</span>
        <span>{project.location}</span>
        <span aria-hidden="true" className="text-rule">·</span>
        <span>{project.status === "ACTIVE" ? (ar ? "نشط" : "Active") : project.status}</span>
      </div>
      <h3 className="h2 mt-2 text-[1.65rem] sm:text-[1.9rem]">
        <Link href={href} className="hover:text-brand-700">
          {pick(project, "title", locale)}
        </Link>
      </h3>
      <p className="mt-3 max-w-2xl text-small leading-relaxed text-ink-soft">
        {pick(project, "desc", locale)}
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-ink/20 pt-4 sm:grid-cols-4">
        {[
          { t: ar ? "الميزانية" : "Budget", v: formatMoney(project.budget, "USD", locale) },
          { t: ar ? "المُحصّل" : "Raised", v: formatMoney(project.raised, "USD", locale) },
          {
            t: ar ? "المُنفَق" : "Spent",
            v: project.verified_spent ? formatMoney(project.spent, "USD", locale) : (ar ? "بانتظار التحقق" : "Awaiting"),
          },
          { t: ar ? "المستهدف" : "Target", v: formatNumber(project.target_beneficiaries, locale) },
        ].map((row) => (
          <div key={row.t} className="border-t border-rule pt-2.5">
            <dt className="text-[11px] text-ink-muted">{row.t}</dt>
            <dd className="mt-1 tabular text-small font-semibold text-ink">{row.v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-center gap-4">
        <ProgressBar value={raised} className="flex-1" label={`${dict.projects.progress}: ${raised}%`} />
        <span className="tabular text-micro font-semibold text-ink">{raised}%</span>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={`/${locale}/donate?project=${project.id}`} className="btn-primary btn-sm">
          {dict.projects.donateButton}
        </Link>
        <Link href={href} className="btn-ghost btn-sm">
          {ar ? "بطاقة المشروع" : "Project record"}
        </Link>
      </div>
    </article>
  );
}
