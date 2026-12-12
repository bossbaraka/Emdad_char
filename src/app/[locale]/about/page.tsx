import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatNumber } from "@/lib/money";
import { Container, PageHeader, SectionIntro, Breadcrumb, Rule } from "@/components/ui";
import { StatusPill } from "@/components/cards";
import { ArrowRight } from "@/components/icons";
import { getOrganization, listSectors } from "@/modules/organization/service";
import { listPublishedPrograms } from "@/modules/programs/service";
import { listPublishedProjects } from "@/modules/projects/service";
import { impactSummary } from "@/modules/reports/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.about.title, description: dict.about.subtitle };
}

export default async function AboutPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const org = await getOrganization();
  const programs = await listPublishedPrograms();
  const sectors = await listSectors();
  const projects = await listPublishedProjects();
  const impact = await impactSummary();

  // Field presence, derived from published project geography rather than a
  // hand-maintained list of place names.
  const locations = Array.from(new Set(projects.map((p) => p.location))).sort();

  return (
    <>
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { label: dict.nav.about },
            ]}
          />
        }
        kicker={ar ? "المؤسسة" : "The organisation"}
        title={dict.about.title}
        lede={dict.about.subtitle}
        meta={
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 text-micro">
            <div>
              <dt className="text-ink-muted">{ar ? "المقر" : "Head office"}</dt>
              <dd className="mt-0.5 font-medium text-ink">{locale === "ar" ? org?.address_ar : org?.address_en}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "البرامج" : "Programmes"}</dt>
              <dd className="mt-0.5 tabular font-medium text-ink">{formatNumber(programs.length, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "القطاعات" : "Sectors"}</dt>
              <dd className="mt-0.5 tabular font-medium text-ink">{formatNumber(sectors.length, locale)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "المشاريع المنشورة" : "Published projects"}</dt>
              <dd className="mt-0.5 tabular font-medium text-ink">{formatNumber(projects.length, locale)}</dd>
            </div>
          </dl>
        }
      />

      {/* 01 — Identity, in two columns of unequal weight. */}
      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">01</span>
                {dict.about.missionTitle}
              </p>
              <p className="mt-6 font-display text-[1.375rem] font-medium leading-[1.5] text-ink sm:text-[1.6rem]">
                {locale === "ar" ? org?.mission_ar : org?.mission_en}
              </p>
              <div className="mt-8 border-t border-ink/20 pt-6">
                <h2 className="text-kicker font-semibold uppercase text-ink-muted">{dict.about.visionTitle}</h2>
                <p className="mt-3 max-w-xl text-lede text-ink-soft">
                  {locale === "ar" ? org?.vision_ar : org?.vision_en}
                </p>
              </div>
            </div>

            <aside className="lg:col-span-5 lg:border-s lg:border-rule lg:ps-10">
              <div className="border border-rule bg-paper p-6">
                <h2 className="text-kicker font-semibold uppercase text-ink-muted">
                  {ar ? "بيانات المؤسسة" : "Organisation record"}
                </h2>
                <dl className="mt-4 space-y-3 text-small">
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{ar ? "الاسم" : "Name"}</dt>
                    <dd className="mt-0.5 font-medium text-ink">{dict.org.name}</dd>
                  </div>
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{dict.contact.officeTitle}</dt>
                    <dd className="mt-0.5 text-ink-soft">{locale === "ar" ? org?.address_ar : org?.address_en}</dd>
                  </div>
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{ar ? "البريد" : "Email"}</dt>
                    <dd className="mt-0.5">
                      {org?.email ? (
                        <a href={`mailto:${org.email}`} className="link">{org.email}</a>
                      ) : (
                        <span className="text-ink-muted">{ar ? "لم يُنشر بعد" : "Not published yet"}</span>
                      )}
                    </dd>
                  </div>
                  <div className="border-t border-rule pt-3">
                    <dt className="text-[11px] text-ink-muted">{ar ? "الهاتف" : "Phone"}</dt>
                    <dd className="mt-0.5 tabular text-ink-soft" dir="ltr">
                      {org?.phone || <span className="font-sans">{ar ? "لم يُنشر بعد" : "Not published yet"}</span>}
                    </dd>
                  </div>
                </dl>
                <p className="mt-5 border-t border-rule pt-4 text-[11px] leading-relaxed text-ink-muted">
                  {ar
                    ? "لا تُنشَر هنا أرقام تسجيل أو شهادات رسمية إلا عندما تكون الوثيقة الداعمة منشورة في أرشيف التقارير. وإلى أن تُنشَر، تُعدّ غير مؤكدة."
                    : "Registration numbers and official certifications appear here only when the supporting document is published in the reports archive. Until then they are treated as unconfirmed."}
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {/* 02 — How we work. Numbered, but not as decorative circles. */}
      <section className="border-t border-rule bg-paper">
        <Container className="section-pad">
          <SectionIntro
            index="02"
            label={dict.about.valuesTitle}
            title={ar ? "ستة التزامات قابلة للفحص" : "Six commitments that can be checked"}
            body={dict.about.valuesSub}
          />
          <ol className="mt-10 grid border-t border-ink/20 sm:grid-cols-2 lg:grid-cols-3">
            {dict.about.values.map((value, i) => (
              <li
                key={value.title}
                className={[
                  "border-b border-rule py-6 sm:pe-8",
                  i % 2 === 1 ? "sm:border-s sm:ps-8" : "",
                  "lg:border-s lg:ps-8 lg:first:border-s-0 lg:first:ps-0",
                  i % 3 === 0 ? "lg:border-s-0 lg:ps-0" : "",
                ].join(" ")}
              >
                <p className="tabular text-kicker font-semibold text-clay-400">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 font-display text-h4 font-semibold text-ink">{value.title}</h3>
                <p className="mt-2 text-small leading-relaxed text-ink-soft">{value.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 03 — Where we work. Derived from published project locations. */}
      <section className="border-t border-rule bg-white">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">03</span>
                {dict.about.areasTitle}
              </p>
              <h2 className="h2 mt-5">{ar ? "الحضور الميداني" : "Field presence"}</h2>
              <p className="mt-4 text-lede text-ink-soft">{dict.about.areasBody}</p>
            </div>
            <div className="lg:col-span-7">
              <Rule label={ar ? "مواقع المشاريع المنشورة" : "Locations of published projects"} />
              <ul className="mt-2">
                {locations.map((location) => {
                  const count = projects.filter((p) => p.location === location).length;
                  return (
                    <li
                      key={location}
                      className="flex items-center justify-between gap-4 border-b border-rule py-3"
                    >
                      <span className="text-small font-medium text-ink">{location}</span>
                      <span className="tabular text-micro text-ink-muted">
                        {formatNumber(count, locale)} {dict.nav.projects}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "تُستخرج هذه القائمة من حقل الموقع في المشاريع المنشورة، ولا تُكتب يدويًا."
                  : "This list is derived from the location field on published projects; it is not maintained by hand."}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* 04 — The programme portfolio, as a register. */}
      <section className="border-t border-rule bg-paper">
        <Container className="section-pad">
          <SectionIntro
            index="04"
            label={dict.nav.programs}
            title={ar ? "المحفظة البرامجية" : "Programme portfolio"}
            body={ar
              ? "لكل برنامج قطاع وميزانية مُجمّعة وعدد مشاريع منشورة."
              : "Each programme carries a sector, aggregated budgets, and a count of published projects."}
          />
          <div className="mt-10 overflow-x-auto">
            <table className="table-editorial min-w-[640px]">
              <caption className="sr-only">{ar ? "البرامج والمشاريع المرتبطة بها" : "Programmes and their linked projects"}</caption>
              <thead>
                <tr>
                  <th scope="col">{ar ? "البرنامج" : "Programme"}</th>
                  <th scope="col">{dict.programs.sector}</th>
                  <th scope="col" className="num">{dict.nav.projects}</th>
                  <th scope="col">{dict.common.status}</th>
                  <th scope="col" className="num">{ar ? "المُحصّل" : "Raised"}</th>
                </tr>
              </thead>
              <tbody>
                {programs.map((program) => {
                  const linked = projects.filter((p) => p.program_id === program.id);
                  const raised = linked.reduce((sum, p) => sum + p.raised, 0);
                  return (
                    <tr key={program.id}>
                      <td>
                        <Link href={`/${locale}/programs/${program.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                          {pick(program, "title", locale)}
                        </Link>
                      </td>
                      <td className="text-ink-muted">{pick(program, "sector_name", locale)}</td>
                      <td className="num">{formatNumber(linked.length, locale)}</td>
                      <td><StatusPill status={program.status} locale={locale} /></td>
                      <td className="num text-ink-soft">
                        {raised > 0
                          ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(raised / 100)
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/impact`} className="btn-secondary btn-sm">
              {ar ? "الأثر والمساءلة" : "Impact and accountability"}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
            <Link href={`/${locale}/reports`} className="btn-ghost btn-sm">
              {dict.nav.reports}
            </Link>
          </div>
        </Container>
      </section>

      {/* 05 — Accountability statement, closing band. */}
      <section className="border-t border-rule bg-brand-800 text-white" data-surface="dark">
        <Container className="py-14 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker text-sky-200">
                <span className="tabular border-e border-white/25 pe-2.5 me-0.5 text-white/70">05</span>
                {ar ? "المساءلة" : "Accountability"}
              </p>
              <h2 className="h2 mt-5 text-white">
                {ar ? "كيف تُنشَر الأرقام" : "How the figures are published"}
              </h2>
            </div>
            <div className="lg:col-span-7">
              <dl className="space-y-4 text-small">
                {[
                  {
                    t: ar ? "المُحصّل من التبرعات" : "Raised",
                    d: ar
                      ? "يُحسَب تلقائيًا من سجلات التبرعات المؤكدة، ويُطرَح منه أي استرداد. الحقل غير قابل للتعديل اليدوي."
                      : "Computed automatically from confirmed donation records, net of refunds. The field cannot be edited by hand.",
                  },
                  {
                    t: ar ? "الإنفاق" : "Expenditure",
                    d: ar
                      ? "لا يُعرض إلا بعد اعتماد الفريق المالي له مقابل الفواتير، ويُسجَّل تاريخ الاعتماد في سجل التدقيق."
                      : "Displayed only after finance approval against receipts; the approval is recorded in the audit log.",
                  },
                  {
                    t: ar ? "عدد المستفيدين" : "Beneficiaries",
                    d: ar
                      ? "رقم مستهدف للتخطيط يُقرّ عند اعتماد المشروع، ويُعرَض بوصفه مستهدفًا لا نتيجة."
                      : "A planning target fixed at approval, and labelled as a target rather than a result.",
                  },
                  {
                    t: ar ? "الوثائق" : "Documents",
                    d: ar
                      ? "لا تُدرج في أرشيف التقارير وثيقة لم تُنشَر فعليًا؛ وتظهر بحالة «غير متاحة» بدل رابط وهمي."
                      : "A document appears in the reports archive only once it is actually published; otherwise it is marked unavailable rather than linked to a placeholder.",
                  },
                ].map((row) => (
                  <div key={row.t} className="border-t border-white/20 pt-3">
                    <dt className="font-semibold text-white">{row.t}</dt>
                    <dd className="mt-1 text-brand-100/75">{row.d}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-[11px] text-brand-100/70">
                {ar ? "البيانات المُجمّعة أعلاه: " : "Aggregates above: "}
                {ar
                  ? `${formatNumber(impact.projects.total, locale)} مشروعًا منشورًا`
                  : `${formatNumber(impact.projects.total, locale)} published projects`}
              </p>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
