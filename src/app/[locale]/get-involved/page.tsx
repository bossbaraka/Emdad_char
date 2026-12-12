import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, percent } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, ProgressBar } from "@/components/ui";
import { VolunteerForm } from "@/components/forms";
import { ArrowRight } from "@/components/icons";
import { listActiveCampaigns } from "@/modules/campaigns/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.getInvolved.title, description: dict.getInvolved.subtitle };
}

/*
 * Get involved.
 *
 * Three ways in — give, volunteer, partner — each on its own footing rather
 * than three identical tiles. Giving leads because it is the action with the
 * most immediate operational effect; volunteering gets the form because it needs
 * the most information; partnering gets a short, specific route to a person.
 */
export default async function GetInvolvedPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const campaigns = await listActiveCampaigns(2);

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.getInvolved }]} />}
        kicker={ar ? "شارك" : "Take part"}
        title={dict.getInvolved.title}
        lede={dict.getInvolved.subtitle}
      />

      {/* Giving — first, and structural rather than decorative. */}
      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">01</span>
                {ar ? "التبرّع" : "Give"}
              </p>
              <h2 className="h2 mt-5">{dict.home.ctaTitle}</h2>
              <p className="mt-4 text-lede text-ink-soft">{dict.home.ctaBody}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/${locale}/donate`} className="btn-primary">
                  {dict.home.ctaButton}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
                <Link href={`/${locale}/donate`} className="btn-ghost">
                  {ar ? "مبلغ آخر" : "Another amount"}
                </Link>
              </div>
              <p className="mt-5 max-w-md text-[11px] leading-relaxed text-ink-muted">{dict.donate.taxNote}</p>
            </div>

            <div className="lg:col-span-7">
              <div className="rule-label">
                <span>{ar ? "حملات مفتوحة" : "Open appeals"}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </div>
              <ul className="mt-1">
                {campaigns.map((campaign) => {
                  const raised = percent(campaign.raised, campaign.target);
                  return (
                    <li key={campaign.id} className="border-b border-rule py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link
                            href={`/${locale}/campaigns/${campaign.slug}`}
                            className="font-display text-h4 font-semibold text-ink hover:text-brand-700 hover:underline"
                          >
                            {pick(campaign, "title", locale)}
                          </Link>
                          <p className="mt-1 text-[11px] text-ink-muted">
                            {formatMoney(campaign.raised, "USD", locale)} {dict.campaigns.raisedOf}{" "}
                            {formatMoney(campaign.target, "USD", locale)} · {raised}%
                          </p>
                        </div>
                        <Link href={`/${locale}/donate?campaign=${campaign.id}`} className="btn-secondary btn-sm shrink-0">
                          {dict.campaigns.donate}
                        </Link>
                      </div>
                      <ProgressBar value={raised} className="mt-3" label={`${pick(campaign, "title", locale)} — ${raised}%`} />
                    </li>
                  );
                })}
                {campaigns.length === 0 && (
                  <li className="border-b border-rule py-4 text-small text-ink-muted">{dict.campaigns.none}</li>
                )}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* Volunteer — the form. */}
      <section id="volunteer" className="scroll-mt-24 border-t border-rule bg-paper">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker">
                <span className="tabular border-e border-rule pe-2.5 me-0.5 text-clay-400">02</span>
                {dict.getInvolved.volunteerTitle}
              </p>
              <h2 className="h2 mt-5">{dict.getInvolved.volunteerFormTitle}</h2>
              <p className="mt-4 text-lede text-ink-soft">{dict.getInvolved.volunteerBody}</p>
              <dl className="mt-6 space-y-3 border-t border-ink/20 pt-4 text-small">
                <div>
                  <dt className="text-[11px] text-ink-muted">{ar ? "مدة المراجعة" : "Review period"}</dt>
                  <dd className="mt-0.5 text-ink-soft">{ar ? "أسبوعيًا" : "Weekly"}</dd>
                </div>
                <div className="border-t border-rule pt-3">
                  <dt className="text-[11px] text-ink-muted">{ar ? "أوقات الدوام" : "Office hours"}</dt>
                  <dd className="mt-0.5 text-ink-soft">{dict.contact.hours}</dd>
                </div>
              </dl>
            </div>
            <div className="lg:col-span-7">
              <div className="border border-rule bg-white p-6 sm:p-8">
                <VolunteerForm dict={dict} />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Partner — a short, specific route. */}
      <section id="partner" className="scroll-mt-24 border-t border-rule bg-brand-800 text-white" data-surface="dark">
        <Container className="py-14 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="kicker text-sky-200">
                <span className="tabular border-e border-white/25 pe-2.5 me-0.5 text-white/70">03</span>
                {dict.getInvolved.partnerTitle}
              </p>
              <h2 className="h2 mt-5 text-white">{ar ? "نتعاون مع من يشاركنا المعايير" : "We work with those who share the standard"}</h2>
              <p className="mt-4 max-w-md text-lede text-brand-100/80">{dict.getInvolved.partnerBody}</p>
              <Link href={`/${locale}/contact`} className="btn-invert mt-6">
                {dict.getInvolved.contactCta}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
            <div className="lg:col-span-7">
              <dl className="space-y-4 text-small">
                {[
                  {
                    t: ar ? "التنفيذ المشترك" : "Co-implementation",
                    d: ar
                      ? "تنفيذ مشترك بموجب اتفاقية مكتوبة، مع تقارير موحّدة وميزانية مشتركة."
                      : "Joint delivery under a written agreement, with unified reporting and a shared budget.",
                  },
                  {
                    t: ar ? "الصناديق المجمّعة" : "Pooled funds",
                    d: ar
                      ? "قبول تمويل مقيّد أو غير مقيّد، مع تقارير على مستوى البند وتدقيق خارجي سنوي."
                      : "Restricted or unrestricted funding accepted, with line-level reporting and an annual external audit.",
                  },
                  {
                    t: ar ? "الدعم العيني واللوجستي" : "In-kind and logistics",
                    d: ar
                      ? "شحنات إغاثة ومستودعات ونقل، بشرط توثيق الملكية والتسليم لصالح المستفيدين لا الجهة المانحة."
                      : "Relief cargo, warehousing and transport, provided ownership and delivery are documented in favour of beneficiaries rather than the donor.",
                  },
                ].map((row) => (
                  <div key={row.t} className="border-t border-white/20 pt-3">
                    <dt className="font-semibold text-white">{row.t}</dt>
                    <dd className="mt-1 text-brand-100/75">{row.d}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
