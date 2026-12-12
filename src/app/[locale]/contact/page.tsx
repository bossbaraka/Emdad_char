import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Container, PageHeader, Breadcrumb } from "@/components/ui";
import { ContactForm } from "@/components/forms";
import { getOrganization } from "@/modules/organization/service";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.contact.title, description: dict.contact.subtitle };
}

/*
 * Contact.
 *
 * A routing page: the reader is told which team handles which kind of enquiry,
 * then given the form. The office block is a plain address record — no map
 * illustration standing in for an office that cannot be visited.
 */

const routing = [
  {
    en: { label: "Programme and field operations", detail: "Project delivery, beneficiary criteria, field access." },
    ar: { label: "البرامج والعمليات الميدانية", detail: "تنفيذ المشاريع، معايير المستفيدين، الوصول الميداني." },
  },
  {
    en: { label: "Finance and reporting", detail: "Donation reconciliation, receipts, published statements." },
    ar: { label: "المالية والتقارير", detail: "مطابقة التبرعات، الإيصالات، البيانات المنشورة." },
  },
  {
    en: { label: "Partnerships and institutions", detail: "Co-implementation, pooled funds, cluster participation." },
    ar: { label: "الشراكات والمؤسسات", detail: "التنفيذ المشترك، الصناديق المجمّعة، المشاركة في المجموعات القطاعية." },
  },
  {
    en: { label: "Media enquiries", detail: "Interviews, photography use, statement requests." },
    ar: { label: "الاستفسارات الإعلامية", detail: "المقابلات، استخدام الصور، طلب البيانات." },
  },
];

export default async function ContactPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const org = await getOrganization();

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.contact }]} />}
        kicker={ar ? "التواصل" : "Contact"}
        title={dict.contact.title}
        lede={dict.contact.subtitle}
      />

      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Form column. */}
            <div className="lg:col-span-7">
              <div className="rule-label">
                <span>{dict.contact.formTitle}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </div>
              <div className="mt-6">
                <ContactForm dict={dict} locale={locale} />
              </div>
              <p className="mt-6 max-w-lg border-t border-rule pt-4 text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "تُستخدم بياناتك للرد على رسالتك فقط، وفق سياسة الخصوصية المنشورة. ولا تُدرَج في أي قائمة بريدية دون موافقة صريحة."
                  : "Your details are used only to reply to your message, under the published privacy policy. They are not added to any mailing list without explicit consent."}
              </p>
            </div>

            {/* Office and routing column. */}
            <aside className="lg:col-span-5 lg:border-s lg:border-rule lg:ps-10">
              <h2 className="rule-label">
                <span>{dict.contact.officeTitle}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </h2>
              <address className="mt-4 space-y-2 text-small not-italic text-ink-soft">
                <p className="font-medium text-ink">{dict.org.name}</p>
                <p>{locale === "ar" ? org?.address_ar : org?.address_en}</p>
                <p>
                  {org?.email ? (
                    <a href={`mailto:${org.email}`} className="link">{org.email}</a>
                  ) : (
                    <span className="text-ink-muted">{ar ? "لم يُنشر بعد" : "Not published yet"}</span>
                  )}
                </p>
                {org?.phone && <p dir="ltr" className="tabular text-start">{org.phone}</p>}
              </address>
              <p className="mt-3 text-[11px] text-ink-muted">{dict.contact.hours}</p>

              <h2 className="rule-label mt-9">
                <span>{ar ? "إلى أي فريق تُوجَّه رسالتك" : "Which team handles what"}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-rule" />
              </h2>
              <dl className="mt-3 space-y-3">
                {routing.map((item) => (
                  <div key={item.en.label} className="border-b border-rule pb-3">
                    <dt className="text-small font-semibold text-ink">{ar ? item.ar.label : item.en.label}</dt>
                    <dd className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{ar ? item.ar.detail : item.en.detail}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-5 text-[11px] leading-relaxed text-ink-muted">
                {ar
                  ? "لطلبات الوثائق المالية تحديدًا، يُرجى ذكر اسم الوثيقة والسنة في العنوان لتصل إلى الفريق المالي مباشرة."
                  : "For financial document requests, name the document and year in the subject line so it reaches the finance team directly."}
              </p>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
