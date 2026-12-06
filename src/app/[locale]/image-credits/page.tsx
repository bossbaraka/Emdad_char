import type { Metadata } from "next";
import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { imageCredits } from "@/lib/image-credits";
import { Section } from "@/components/ui";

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

export default async function ImageCreditsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "ar";
  const ar = locale === "ar";

  return (
    <Section tone="cream" className="py-16">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow mb-3">{ar ? "الشفافية" : "Transparency"}</p>
        <h1 className="h1 text-3xl sm:text-4xl">{ar ? "مصادر الصور" : "Image credits"}</h1>
        <p className="lede mt-5 text-ink-soft">
          {ar
            ? "نستخدم صورًا موثّقة المصدر ومرخّصة لإعادة النشر. الصور توضيحية ولا تُعد دليلًا على تنفيذ نشاط برنامجي بعينه، ولا يعني ظهور الأشخاص موافقتهم على تأييد المؤسسة."
            : "We use documented, freely licensed photographs. Images are illustrative; they do not document a specific programme activity, and the people shown do not endorse the organization."}
        </p>

        <div className="mt-10 space-y-6">
          {imageCredits.map((credit) => (
            <article key={credit.src} className="card p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={credit.src}
                alt={credit.title[locale]}
                className="mb-5 aspect-[16/10] w-full rounded-lg object-cover"
                loading="lazy"
              />
              <h2 className="h3 text-xl">{credit.title[locale]}</h2>
              <p className="mt-3 text-sm text-ink-soft">
                {ar ? "الصورة:" : "Photograph:"} {credit.author}
                {credit.date ? ` · ${credit.date}` : ""}
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                {ar ? "التعديلات:" : "Changes:"} {credit.changes[locale]}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                <a href={credit.source} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 hover:underline">
                  {ar ? "المصدر على ويكيميديا كومنز" : "Source on Wikimedia Commons"}
                </a>
                <a href={credit.licenseUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 hover:underline">
                  {credit.license}
                </a>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-8 text-sm text-ink-muted">
          {ar ? "لأي استفسار حول صورة، " : "For image enquiries, "}
          <Link href={`/${locale}/contact`} className="font-semibold text-brand-700 hover:underline">
            {ar ? "تواصل معنا" : "contact us"}
          </Link>
          .
        </p>
      </div>
    </Section>
  );
}
