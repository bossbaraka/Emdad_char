import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section } from "@/components/ui";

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
    ["Refunds", "Requests for a refund of a donation are considered case by case. Write to info@emdad.org with the donation reference within 30 days."],
    ["Accuracy", "We publish financial and programme figures only after internal verification. Where a figure has not been verified, the website states so explicitly rather than presenting an estimate as a result."],
  ],
  ar: [
    ["استخدام الموقع", "يُقدَّم محتوى هذا الموقع للإعلام عن العمل الإنساني للمؤسسة، ويمكنك مشاركته واقتباسه مع الإشارة إلى المصدر."],
    ["التبرعات", "يصبح التبرع نهائيًا فقط عندما يؤكد مزوّد الدفع العملية ويُستلَم المبلغ. ولا تُعدّ صفحات التأكيد التي لم يتحقق منها المزوّد بعد تبرعًا مكتملًا."],
    ["التبرعات المخصّصة", "عند تخصيص تبرعك لمشروع أو حملة نُطبّقه على ذلك الغرض. وإذا تجاوز المشروع حاجته أو تعذّر تنفيذه، تُوجَّه الأموال المتبقية إلى برنامج وثيق الصلة ويُبلَّغ عن ذلك."],
    ["الاسترداد", "تُدرس طلبات استرداد التبرعات كل حالة على حدة. راسلنا على info@emdad.org مع رقم التبرع خلال 30 يومًا."],
    ["الدقة", "لا ننشر الأرقام المالية والبرامجية إلا بعد التحقق الداخلي، وحيث لم يتم التحقق من رقم يُوضَّح ذلك صراحةً بدلًا من عرض تقدير كنتيجة."],
  ],
};

export default async function TermsPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const sections = content[locale];

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page max-w-3xl py-14">
          <h1 className="h1 text-3xl sm:text-4xl">{dict.footer.terms}</h1>
        </div>
      </header>
      <Section tone="cream">
        <div className="mx-auto max-w-3xl space-y-8">
          {sections.map(([title, body]) => (
            <div key={title}>
              <h2 className="h3 mb-2">{title}</h2>
              <p className="prose-body">{body}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
