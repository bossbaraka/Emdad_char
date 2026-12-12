import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDateShort, formatMoney, percent, daysLeft } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, ProgressBar, EmptyState, Pill } from "@/components/ui";
import { listPublicCampaigns } from "@/modules/campaigns/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.campaigns.title, description: dict.campaigns.subtitle };
}

/*
 * Appeals index.
 *
 * An appeal is a time-bound, costed request, so the page is built as a dated
 * briefing list: every open appeal gets a number, a deadline, a funding meter
 * and the unit its money buys. Closed appeals fall below in a quieter register
 * because they are an archive, not a solicitation.
 */
export default async function CampaignsPage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const campaigns = await listPublicCampaigns();
  const active = campaigns.filter((c) => c.status === "ACTIVE");
  const completed = campaigns.filter((c) => c.status !== "ACTIVE");

  const totalSought = active.reduce((sum, c) => sum + c.target, 0);
  const totalRaised = active.reduce((sum, c) => sum + c.raised, 0);

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.campaigns }]} />}
        kicker={ar ? "النداءات" : "Appeals"}
        title={dict.campaigns.title}
        lede={dict.campaigns.subtitle}
        meta={
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 text-micro">
            <div>
              <dt className="text-ink-muted">{ar ? "حملات مفتوحة" : "Open appeals"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{active.length}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{ar ? "المُحصّل" : "Raised"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatMoney(totalRaised, "USD", locale)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-ink-muted">{ar ? "إجمالي المطلوب" : "Total sought"}</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">{formatMoney(totalSought, "USD", locale)}</dd>
            </div>
          </dl>
        }
      />

      <section className="bg-white">
        <Container className="section-pad">
          <div className="rule-label">
            <span>{ar ? "حملات مفتوحة" : "Open appeals"}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
            <span className="tabular normal-case tracking-normal text-ink-muted">{active.length}</span>
          </div>

          {active.length === 0 ? (
            <div className="mt-6">
              <EmptyState title={ar ? "لا حملات مفتوحة" : "No open appeals"}>
                {dict.campaigns.none}
              </EmptyState>
            </div>
          ) : (
            <ol className="mt-1">
              {active.map((campaign, i) => {
                const raised = percent(campaign.raised, campaign.target);
                const days = daysLeft(campaign.deadline);
                const href = `/${locale}/campaigns/${campaign.slug}`;
                return (
                  <li key={campaign.id} className="grid gap-5 border-b border-rule py-7 lg:grid-cols-12 lg:gap-8">
                    <div className="lg:col-span-3">
                      <p className="tabular text-kicker font-semibold text-clay-400">
                        {ar ? "نداء" : "APPEAL"} {String(i + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-1.5 text-micro text-ink-muted">
                        {campaign.deadline
                          ? `${ar ? "حتى" : "until"} ${formatDateShort(campaign.deadline, locale)}`
                          : ar
                            ? "بدون موعد نهائي"
                            : "No deadline"}
                      </p>
                      {days !== null && days > 0 && (
                        <p className="tabular mt-0.5 text-[11px] text-ink-muted">
                          {dict.common.daysLeft.replace("{{days}}", String(days))}
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-6">
                      <h2 className="font-display text-h3 font-semibold leading-snug text-ink">
                        <Link href={href} className="hover:text-brand-700">{pick(campaign, "title", locale)}</Link>
                      </h2>
                      <p className="mt-2 max-w-2xl text-small leading-relaxed text-ink-soft">
                        {pick(campaign, "desc", locale)}
                      </p>
                      {campaign.project_title_en && campaign.project_slug && (
                        <p className="mt-2 text-[11px] text-ink-muted">
                          {ar ? "الشروع المرتبط: " : "Linked project: "}
                          <Link href={`/${locale}/projects/${campaign.project_slug}`} className="link-quiet">
                            {pick(campaign, "project_title", locale)}
                          </Link>
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="tabular font-display text-[1.25rem] font-semibold leading-none text-ink">
                          {formatMoney(campaign.raised, "USD", locale)}
                        </p>
                        <span className="tabular text-[11px] text-ink-muted">{raised}%</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        {dict.campaigns.raisedOf} {formatMoney(campaign.target, "USD", locale)}
                      </p>
                      <ProgressBar value={raised} className="mt-2" label={`${pick(campaign, "title", locale)} — ${raised}%`} />
                      <Link href={`/${locale}/donate?campaign=${campaign.id}`} className="btn-primary btn-sm mt-4 w-full">
                        {dict.campaigns.donate}
                      </Link>
                      <Link href={href} className="btn-ghost btn-sm mt-2 w-full">
                        {dict.common.learnMore}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {completed.length > 0 && (
            <div className="mt-16">
              <div className="rule-label">
                <span>{ar ? "أرشيف الحملات" : "Closed appeals"}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                <span className="tabular normal-case tracking-normal text-ink-muted">{completed.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="table-editorial mt-1">
                  <caption className="sr-only">{ar ? "حملات مغلقة ومحصّلاتها" : "Closed appeals and their totals"}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{ar ? "الحملة" : "Appeal"}</th>
                      <th scope="col">{dict.common.status}</th>
                      <th scope="col" className="num">{dict.projects.raised}</th>
                      <th scope="col" className="num">{dict.common.target}</th>
                      <th scope="col" className="num hidden sm:table-cell">{dict.campaigns.deadline}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {completed.map((campaign) => (
                      <tr key={campaign.id}>
                        <td>
                          <Link href={`/${locale}/campaigns/${campaign.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                            {pick(campaign, "title", locale)}
                          </Link>
                        </td>
                        <td><Pill tone="neutral">{dict.campaigns.closed}</Pill></td>
                        <td className="num">{formatMoney(campaign.raised, "USD", locale)}</td>
                        <td className="num text-ink-soft">{formatMoney(campaign.target, "USD", locale)}</td>
                        <td className="num hidden text-ink-soft sm:table-cell">{formatDateShort(campaign.deadline, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
