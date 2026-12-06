import type { Metadata } from "next";
import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { imageCredits } from "@/lib/image-credits";
import { Container, PageHeader, Breadcrumb } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "ar" ? "مصادر الصور" : "Image credits",
    description:
      locale === "ar"
        ? "مصادر الصور ورخص الاستخدام والتنويهات اللازمة."
        : "Photograph sources, licenses, and required attribution.",
  };
}

/*
 * Image credits.
 *
 * Presented as a rights register — each photograph with its author, date,
 * licence, and the exact changes made — because that is what the licence
 * requires and what a picture editor will actually need. The standing statement
 * about illustrative imagery sits at the top, in plain language, so no reader
 * can mistake a credited news photograph for a photograph of EMDAD's own work.
 */
export default async function ImageCreditsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "ar";
  const ar = locale === "ar";

  return (
    <>
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: ar ? "الرئيسية" : "Home" },
              { label: ar ? "مصادر الصور" : "Image credits" },
            ]}
          />
        }
        kicker={ar ? "الشفافية" : "Transparency"}
        title={ar ? "مصادر الصور" : "Image credits"}
        lede={
          ar
            ? "نستخدم صورًا موثّقة المصدر ومرخّصة لإعادة النشر."
            : "We use documented, freely licensed photographs."
        }
      >
        <div className="mt-8 max-w-2xl border-s-2 border-brand-600 bg-paper px-4 py-3">
          <p className="text-small leading-relaxed text-ink-soft">
            {ar
              ? "الصور المستخدمة في هذا الموقع توضيحية للسياق، ولا تُعد دليلًا على تنفيذ نشاط برنامجي بعينه، ولا يعني ظهور الأشخاص فيها موافقتهم على تأييد المؤسسة. وحيث تتوفر صورة من عملياتنا الموثّقة، تُنشَر بوسم صريح يوضّح ذلك."
              : "Photographs on this site illustrate the context; they do not document a specific programme activity, and the people shown do not endorse the organisation. Where a photograph of our own documented operations is available, it is published with an explicit label saying so."}
          </p>
        </div>
      </PageHeader>

      <section className="bg-white">
        <Container className="section-pad">
          <div className="rule-label">
            <span>{ar ? "سجل الحقوق" : "Rights register"}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
            <span className="tabular normal-case tracking-normal text-ink-muted">{imageCredits.length}</span>
          </div>

          <ul className="mt-2">
            {imageCredits.map((credit, i) => (
              <li key={credit.src} className="grid gap-6 border-b border-rule py-8 md:grid-cols-12 md:gap-10">
                <div className="md:col-span-3">
                  <p className="tabular text-kicker font-semibold text-clay-400">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={credit.src}
                    alt={credit.title[locale]}
                    className="photo mt-3 aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                </div>

                <div className="md:col-span-9">
                  <h2 className="font-display text-h4 font-semibold text-ink">{credit.title[locale]}</h2>

                  <dl className="mt-4 grid gap-x-8 gap-y-3 text-small sm:grid-cols-2">
                    <div className="border-t border-rule pt-2">
                      <dt className="text-[11px] text-ink-muted">{ar ? "المصوّر" : "Photographer"}</dt>
                      <dd className="mt-0.5 text-ink-soft">{credit.author}</dd>
                    </div>
                    {credit.date && (
                      <div className="border-t border-rule pt-2">
                        <dt className="text-[11px] text-ink-muted">{ar ? "التاريخ" : "Date"}</dt>
                        <dd className="tabular mt-0.5 text-ink-soft">{credit.date}</dd>
                      </div>
                    )}
                    <div className="border-t border-rule pt-2">
                      <dt className="text-[11px] text-ink-muted">{ar ? "الرخصة" : "Licence"}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={credit.licenseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link"
                        >
                          {credit.license}
                          <span className="sr-only"> ({ar ? "يفتح في نافذة جديدة" : "opens in a new tab"})</span>
                        </a>
                      </dd>
                    </div>
                    <div className="border-t border-rule pt-2">
                      <dt className="text-[11px] text-ink-muted">{ar ? "المصدر" : "Source"}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={credit.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link"
                        >
                          {ar ? "ويكيميديا كومنز" : "Wikimedia Commons"}
                          <span className="sr-only"> ({ar ? "يفتح في نافذة جديدة" : "opens in a new tab"})</span>
                        </a>
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 border-t border-rule pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {ar ? "التعديلات" : "Changes made"}
                    </p>
                    <p className="mt-1 text-small leading-relaxed text-ink-soft">{credit.changes[locale]}</p>
                  </div>

                  <p className="mt-3 text-[11px] text-ink-muted" dir="ltr">
                    {credit.src}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 max-w-2xl text-small text-ink-muted">
            {ar ? "لأي استفسار حول صورة، " : "For an enquiry about a photograph, "}
            <Link href={`/${locale}/contact`} className="link">
              {ar ? "تواصل معنا" : "contact us"}
            </Link>
            .
          </p>
        </Container>
      </section>
    </>
  );
}
