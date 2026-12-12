import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import Link from "next/link";
import { Container, Breadcrumb } from "@/components/ui";
import { getOrganization } from "@/modules/organization/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.footer.terms };
}

const content = {
  en: [
    ["Use of this website", "The content of this website is provided for information about the organization's humanitarian work. You may share and quote it with attribution."],
    ["Donations", "A donation becomes final only when the payment provider confirms the transaction and the funds are received. Confirmation pages that have not yet been verified by the provider do not constitute a completed donation."],
    ["Designated gifts", "Where you designate a gift to a project or campaign, we apply it to that purpose. If a project becomes overfunded or cannot proceed, remaining funds are applied to a closely related program, and this is reported."],
    ["Refunds", "Requests for a refund of a donation are considered case by case. Write to {EMAIL} with the donation reference within 30 days."],
    ["Accuracy", "We publish financial and programme figures only after internal verification. Where a figure has not been verified, the website states so explicitly rather than presenting an estimate as a result."],
  ],
  ar: [
    ["استخدام الموقع", "يُقدَّم محتوى هذا الموقع للإعلام عن العمل الإنساني للمؤسسة، ويمكنك مشاركته واقتباسه مع الإشارة إلى المصدر."],
    ["التبرعات", "يصبح التبرع نهائيًا فقط عندما يؤكد مزوّد الدفع العملية ويُستلَم المبلغ. ولا تُعدّ صفحات التأكيد التي لم يتحقق منها المزوّد بعد تبرعًا مكتملًا."],
    ["التبرعات المخصّصة", "عند تخصيص تبرعك لمشروع أو حملة نُطبّقه على ذلك الغرض. وإذا تجاوز المشروع حاجته أو تعذّر تنفيذه، تُوجَّه الأموال المتبقية إلى برنامج وثيق الصلة ويُبلَّغ عن ذلك."],
    ["الاسترداد", "تُدرس طلبات استرداد التبرعات كل حالة على حدة. راسلنا على {EMAIL} مع رقم التبرع خلال 30 يومًا."],
    ["الدقة", "لا ننشر الأرقام المالية والبرامجية إلا بعد التحقق الداخلي، وحيث لم يتم التحقق من رقم يُوضَّح ذلك صراحةً بدلًا من عرض تقدير كنتيجة."],
  ],
};

export default async function TermsPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const org = await getOrganization();
  const contactEmail = org?.email || (ar ? "بريد المؤسسة في صفحة التواصل" : "the address on the contact page");
  const sections = content[locale].map(([title, body]) => [title, body.replace("{EMAIL}", contactEmail)] as const);

  return (
    <>
      <header className="border-b border-rule bg-white">
        <Container width="narrow" className="pb-8 pt-8">
          <Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.footer.terms }]} />
          <p className="kicker mt-8">{ar ? "قانوني" : "Legal"}</p>
          <h1 className="mt-3 font-display text-[1.9rem] font-semibold tracking-tight text-ink sm:text-[2.4rem]">
            {dict.footer.terms}
          </h1>
        </Container>
      </header>

      <article className="bg-white">
        <Container width="narrow" className="py-12">
          <div className="space-y-8">
            {sections.map(([title, body], i) => (
              <section key={title} className="border-t border-rule pt-6 first:border-t-0 first:pt-0">
                <h2 className="font-display text-h4 font-semibold text-ink">
                  <span className="tabular pe-2 text-clay-400">{String(i + 1).padStart(2, "0")}</span>
                  {title}
                </h2>
                <p className="mt-2 text-[1rem] leading-[1.8] text-ink-soft">{body}</p>
              </section>
            ))}
          </div>
          <footer className="mt-10 border-t border-rule pt-5 text-small text-ink-muted">
            {ar ? "للتواصل بشأن هذه الشروط، " : "About these terms, "}
            <Link href={`/${locale}/contact`} className="link">{ar ? "تواصل معنا" : "contact us"}</Link>.
          </footer>
        </Container>
      </article>
    </>
  );
}
