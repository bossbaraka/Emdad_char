import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section } from "@/components/ui";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.footer.privacy };
}

const content = {
  en: [
    ["What we collect", "We collect only the information needed to process a donation, respond to an inquiry or manage a volunteer application: name, email address, phone number and — where required by payment providers — a billing country. We do not store card numbers or CVV codes at any time."],
    ["How we use it", "Donation data is used to issue a receipt, reconcile the transaction against organizational records and, where you have agreed, to keep you informed about our work. Inquiry data is used solely to respond to your message."],
    ["Beneficiary data", "Records relating to people receiving assistance are held separately, with access restricted to authorized staff. They are never published in identifiable form. Only anonymous aggregate statistics are public."],
    ["Data retention", "Donation records are retained for the period required by charitable and tax regulations. Inquiry and volunteer records are reviewed annually and deleted when no longer needed."],
    ["Your rights", "You may request access to, correction of, or deletion of the personal information we hold about you by writing to info@emdad.org. We respond within 30 days."],
    ["Transfers and processors", "Payments are processed by Stripe. Email delivery and hosting are handled by contracted processors under data-processing agreements."],
  ],
  ar: [
    ["ما نجمع", "نجمع فقط المعلومات اللازمة لمعالجة تبرع أو الرد على استفسار أو إدارة طلب تطوّع: الاسم والبريد الإلكتروني ورقم الهاتف، وبلد الفوترة عند الحاجة لدى مزوّد الدفع. لا نخزّن أرقام البطاقات أو رموز التحقق في أي وقت."],
    ["كيف نستخدمها", "تُستخدم بيانات التبرع لإصدار إيصال ومطابقة العملية بسجلات المؤسسة، ولإطلاعك على عملنا إن وافقت على ذلك. وتُستخدم بيانات الاستفسارات للرد على رسالتك فقط."],
    ["بيانات المستفيدين", "تُحفظ سجلات الأشخاص الذين يتلقون المساعدة بشكل منفصل، ويقتصر الوصول إليها على الموظفين المصرّح لهم، ولا تُنشر أبدًا بشكل يمكن التعرف فيه على أصحابها. وتُنشر الإحصاءات الإجمالية المجهولة فقط."],
    ["الاحتفاظ بالبيانات", "تُحفظ سجلات التبرعات للمدة التي تتطلبها اللوائح الخيرية والضريبية. وتُراجع سجلات الاستفسارات والتطوّع سنويًا وتُحذف عند عدم الحاجة إليها."],
    ["حقوقك", "يحق لك طلب الوصول إلى المعلومات الشخصية التي نحتفظ بها عنك أو تصحيحها أو حذفها عبر الكتابة إلى info@emdad.org، ونرد خلال 30 يومًا."],
    ["النقل والمعالجون", "تُعالَج المدفوعات عبر Stripe، ويُدار البريد الإلكتروني والاستضافة بواسطة معالجين متعاقدين وفق اتفاقيات معالجة البيانات."],
  ],
};

export default async function PrivacyPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const sections = content[locale];

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page max-w-3xl py-14">
          <h1 className="h1 text-3xl sm:text-4xl">{dict.footer.privacy}</h1>
          <p className="mt-3 text-sm text-ink-muted">{locale === "ar" ? "آخر تحديث: ديسمبر 2025" : "Last updated: December 2025"}</p>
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
