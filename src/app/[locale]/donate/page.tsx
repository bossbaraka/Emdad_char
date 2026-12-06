import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatMoney, percent } from "@/lib/money";
import { Container, Breadcrumb, ProgressBar, Pill } from "@/components/ui";
import { DonationForm } from "@/components/donation-form";
import { listProjectsForSelect } from "@/modules/projects/service";
import { listCampaignsForSelect } from "@/modules/campaigns/service";
import { stripeConfigured } from "@/modules/payments/stripe";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.donate.title, description: dict.donate.subtitle, robots: { index: true } };
}

/*
 * Donation.
 *
 * The design goal is a single uninterrupted task. The page therefore has no
 * navigation beyond a way back, no imagery competing with the form, and no
 * second call to action. The trust information is placed where a donor actually
 * hesitates — beside the amount and beside the payment button — rather than in a
 * marketing block underneath the fold.
 *
 * The right-hand rail states what will happen to the money, in the order a
 * donor asks it: which fund, how it is allocated, who processes the payment.
 */
export default async function DonatePage({
  params: pendingParams,
  searchParams: pendingSearchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ project?: string; campaign?: string }>;
}) {
  const params = await pendingParams;
  const searchParams = await pendingSearchParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const projects = listProjectsForSelect();
  const campaigns = listCampaignsForSelect();
  const paymentsEnabled = stripeConfigured();

  // If the visitor arrived from a campaign, name it in the header so the context
  // is never lost between the appeal page and the payment page.
  const designatedCampaign = searchParams.campaign
    ? campaigns.find((c) => c.id === searchParams.campaign)
    : undefined;
  const designatedProject = searchParams.project
    ? projects.find((p) => p.id === searchParams.project)
    : undefined;

  return (
    <>
      <header className="border-b border-rule bg-white">
        <Container className="pb-8 pt-8">
          <Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.donate }]} />
          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-8">
              <h1 className="font-display text-[1.9rem] font-semibold tracking-tight text-ink sm:text-[2.3rem]">
                {dict.donate.title}
              </h1>
              <p className="mt-3 max-w-xl text-lede text-ink-soft">{dict.donate.subtitle}</p>
            </div>
            <div className="lg:col-span-4">
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <Pill tone={paymentsEnabled ? "success" : "warning"}>
                  {paymentsEnabled
                    ? ar ? "الدفع مُفعّل" : "Payments live"
                    : dict.donate.devModeTitle}
                </Pill>
                <Pill tone="outline">{ar ? "بلا رسوم إضافية" : "No added fees"}</Pill>
              </div>
            </div>
          </div>

          {(designatedCampaign || designatedProject) && (
            <div className="mt-6 border-s-2 border-brand-600 bg-paper px-4 py-3">
              <p className="text-kicker font-semibold uppercase text-ink-muted">
                {ar ? "تبرّع مُخصّص لـ" : "Designated to"}
              </p>
              <p className="mt-1 font-display text-h4 font-semibold text-ink">
                {designatedCampaign
                  ? pick(designatedCampaign, "title", locale)
                  : designatedProject
                    ? pick(designatedProject, "title", locale)
                    : null}
              </p>
            </div>
          )}
        </Container>
      </header>

      <section className="bg-white">
        <Container className="py-10 sm:py-14">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              <DonationForm
                dict={dict}
                locale={locale}
                projects={projects}
                campaigns={campaigns}
                initialProjectId={searchParams.project}
                initialCampaignId={searchParams.campaign}
                paymentsEnabled={paymentsEnabled}
              />
            </div>

            {/* Allocation rail. */}
            <aside className="lg:col-span-4 lg:border-s lg:border-rule lg:ps-10">
              <div className="space-y-8">
                <div>
                  <h2 className="rule-label">
                    <span>{dict.donate.allocationTitle}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <p className="mt-3 text-small leading-relaxed text-ink-soft">{dict.donate.allocationBody}</p>
                </div>

                <div>
                  <h2 className="rule-label">
                    <span>{ar ? "ما يحدث بعد الدفع" : "What happens next"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <ol className="mt-3 space-y-3">
                    {[
                      {
                        t: ar ? "تأكيد المزوّد" : "Provider confirmation",
                        d: ar
                          ? "يؤكد مزوّد الدفع العملية، ولا يُحتسب المبلغ قبل ذلك."
                          : "The payment provider confirms the transaction; the amount is not counted before then.",
                      },
                      {
                        t: ar ? "إصدار الإيصال" : "Receipt issued",
                        d: ar
                          ? "يُرسَل إيصال بالبريد الإلكتروني إلى العنوان الذي أدخلته."
                          : "A receipt is emailed to the address you enter.",
                      },
                      {
                        t: ar ? "ظهوره في السجل" : "Appears in the ledger",
                        d: ar
                          ? "يُضاف المبلغ إلى المُحصّل في المشروع أو الحملة، ويظهر في سجل الشفافية."
                          : "The amount is added to the project or campaign total and appears in the transparency record.",
                      },
                    ].map((row, i) => (
                      <li key={row.t} className="grid grid-cols-[1.5rem_1fr] gap-2 border-t border-rule pt-3">
                        <span className="tabular text-[11px] text-clay-400">{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <p className="text-small font-semibold text-ink">{row.t}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{row.d}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h2 className="rule-label">
                    <span>{ar ? "الأمان والخصوصية" : "Security and privacy"}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                  </h2>
                  <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-ink-muted">
                    <li>
                      {ar
                        ? "لا تمرّ بيانات بطاقتك عبر خوادمنا؛ تُعالَج بالكامل لدى مزوّد الدفع."
                        : "Card details never pass through our servers; they are processed entirely by the payment provider."}
                    </li>
                    <li>
                      {ar
                        ? "يمكنك التبرع دون الكشف عن اسمك باختيار التبرع المجهول في النموذج."
                        : "You can give without disclosing your name by selecting anonymous giving in the form."}
                    </li>
                    <li>
                      <Link href={`/${locale}/legal/privacy`} className="link-quiet">
                        {dict.footer.privacy}
                      </Link>
                    </li>
                  </ul>
                </div>

                {!paymentsEnabled && (
                  <div className="border border-ochre-100 bg-ochre-50 p-4">
                    <p className="text-small font-semibold text-ochre-700">{dict.donate.devModeTitle}</p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ochre-700">{dict.donate.devModeBody}</p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {/* Costed units, below the form: useful context, not a competing action. */}
      {designatedCampaign && (
        <section className="border-t border-rule bg-paper">
          <Container className="py-10">
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { v: "$120", l: ar ? "حقيبة مأوى لأسرة" : "Shelter kit, one family" },
                { v: "$15", l: ar ? "عشر وجبات ساخنة" : "Ten hot meals" },
                { v: "$60", l: ar ? "شهر تعليم لطفل" : "One month of classes, one child" },
              ].map((unit) => (
                <div key={unit.v} className="border-t border-ink/20 pt-3">
                  <p className="tabular font-display text-h3 font-semibold text-ink">{unit.v}</p>
                  <p className="mt-1 text-small text-ink-soft">{unit.l}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
