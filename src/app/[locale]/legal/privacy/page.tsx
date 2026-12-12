import type { Metadata } from "next";
import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Container, Breadcrumb } from "@/components/ui";
import { getOrganization } from "@/modules/organization/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.footer.privacy };
}

const content = {
  en: [
    ["What we collect", "We collect only the information needed to respond to an inquiry or manage a volunteer application: name, email address and phone number. When you follow an external donation link, any information you submit is handled by that destination under its own privacy notice. This website does not collect or store card numbers or CVV codes."],
    ["How we use it", "Inquiry data is used solely to respond to your message. Existing donation records are retained for accounting and regulatory purposes. Donations made through an external destination are handled by that destination and may not be automatically recorded on this website."],
    ["Beneficiary data", "Records relating to people receiving assistance are held separately, with access restricted to authorized staff. They are never published in identifiable form. Only anonymous aggregate statistics are public."],
    ["Data retention", "Donation records are retained for the period required by charitable and tax regulations. Inquiry and volunteer records are reviewed annually and deleted when no longer needed."],
    ["Your rights", "You may request access to, correction of, or deletion of the personal information we hold about you by writing to {EMAIL}. We respond within 30 days."],
    ["Transfers and processors", "When you open an external donation link, you move to the destination organisation or platform. Information you enter there is governed by its privacy notice. Email delivery and this website's hosting are handled by contracted processors under data-processing agreements."],
  ],
  ar: [
    ["ما نجمع", "نجمع فقط المعلومات اللازمة لمعالجة تبرع أو الرد على استفسار أو إدارة طلب تطوّع: الاسم والبريد الإلكتروني ورقم الهاتف، وبلد الفوترة عند الحاجة لدى مزوّد الدفع. لا نخزّن أرقام البطاقات أو رموز التحقق في أي وقت."],
    ["كيف نستخدمها", "تُستخدم بيانات التبرع لإصدار إيصال ومطابقة العملية بسجلات المؤسسة، ولإطلاعك على عملنا إن وافقت على ذلك. وتُستخدم بيانات الاستفسارات للرد على رسالتك فقط."],
    ["بيانات المستفيدين", "تُحفظ سجلات الأشخاص الذين يتلقون المساعدة بشكل منفصل، ويقتصر الوصول إليها على الموظفين المصرّح لهم، ولا تُنشر أبدًا بشكل يمكن التعرف فيه على أصحابها. وتُنشر الإحصاءات الإجمالية المجهولة فقط."],
    ["الاحتفاظ بالبيانات", "تُحفظ سجلات التبرعات للمدة التي تتطلبها اللوائح الخيرية والضريبية. وتُراجع سجلات الاستفسارات والتطوّع سنويًا وتُحذف عند عدم الحاجة إليها."],
    ["حقوقك", "يحق لك طلب الوصول إلى المعلومات الشخصية التي نحتفظ بها عنك أو تصحيحها أو حذفها عبر الكتابة إلى {EMAIL}، ونرد خلال 30 يومًا."],
    ["النقل والمعالجون", "عند فتح رابط تبرع خارجي، تنتقل إلى موقع الجهة أو المنصة المشغّلة، وتخضع المعلومات التي تدخلها لسياسة الخصوصية الخاصة بها. يُدار البريد الإلكتروني واستضافة هذا الموقع بواسطة معالجين متعاقدين وفق اتفاقيات معالجة البيانات."],
  ],
};

export default async function PrivacyPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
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
          <Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.footer.privacy }]} />
          <p className="kicker mt-8">{ar ? "قانوني" : "Legal"}</p>
          <h1 className="mt-3 font-display text-[1.9rem] font-semibold tracking-tight text-ink sm:text-[2.4rem]">
            {dict.footer.privacy}
          </h1>
          <p className="mt-3 text-micro text-ink-muted">
            {ar ? "آخر تحديث: ديسمبر ٢٠٢٥" : "Last updated: December 2025"}
          </p>
        </Container>
      </header>

      <article className="bg-white">
        <Container width="narrow" className="py-12">
          <nav aria-label={ar ? "محتويات الصفحة" : "On this page"} className="mb-10 border-y border-rule py-4">
            <ol className="grid gap-1.5 text-small sm:grid-cols-2">
              {sections.map(([title], i) => (
                <li key={title}>
                  <a href={`#s-${i + 1}`} className="text-ink-soft underline decoration-rule underline-offset-4 hover:text-brand-700 hover:decoration-brand-400">
                    <span className="tabular pe-2 text-clay-400">{String(i + 1).padStart(2, "0")}</span>
                    {title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-8">
            {sections.map(([title, body], i) => (
              <section key={title} id={`s-${i + 1}`} className="scroll-mt-24 border-t border-rule pt-6 first:border-t-0 first:pt-0">
                <h2 className="font-display text-h4 font-semibold text-ink">
                  <span className="tabular pe-2 text-clay-400">{String(i + 1).padStart(2, "0")}</span>
                  {title}
                </h2>
                <p className="mt-2 text-[1rem] leading-[1.8] text-ink-soft">{body}</p>
              </section>
            ))}
          </div>

          <footer className="mt-10 border-t border-rule pt-5 text-small text-ink-muted">
            {ar ? "لأي سؤال حول هذه السياسة، " : "Questions about this policy, "}
            <Link href={`/${locale}/contact`} className="link">{ar ? "تواصل معنا" : "contact us"}</Link>.
          </footer>
        </Container>
      </article>
    </>
  );
}
