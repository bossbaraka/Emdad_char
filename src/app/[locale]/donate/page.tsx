import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { Container } from "@/components/ui";
import { getDictionary } from "@/lib/i18n";
import { getSafeDonationLinks } from "@/lib/donation-links";
import { isLocale } from "@/lib/locales";

const copy = {
  ar: {
    eyebrow: "بوابة التبرع الرسمية",
    title: "اختر طريقة عطائك",
    intro: "روابط التبرع الرسمية المعتمدة من إمداد الخير، في مكان واحد.",
    methods: "طرق التبرع المتاحة",
    emptyTitle: "يجري تجهيز روابط التبرع الرسمية",
    emptyBody: "لم تُضف وسائل تبرع معتمدة بعد. تواصل معنا للاستفسار، وسنحدّث هذه الصفحة عند جاهزية الروابط الرسمية.",
    contact: "تواصل مع المؤسسة",
    campaigns: "استكشف الحملات المفتوحة",
    reports: "اطّلع على التقارير والشفافية",
    external: "يفتح الرابط الرسمي في نافذة جديدة",
    trust: "تأكد من أن عنوان الرابط يعود إلى الجهة أو المنصة الرسمية قبل إدخال أي معلومات.",
    ledgerNote: "قد لا تنعكس التبرعات التي تتم عبر وجهات خارجية تلقائيًا في الأرقام المنشورة على هذا الموقع.",
    home: "العودة إلى الموقع",
  },
  en: {
    eyebrow: "Official giving hub",
    title: "Choose how to give",
    intro: "Official Emdad Al-Khair donation destinations, gathered in one place.",
    methods: "Available giving methods",
    emptyTitle: "Official donation links are being prepared",
    emptyBody: "No approved donation destinations have been added yet. Contact us with questions; this page will be updated once the official links are ready.",
    contact: "Contact the foundation",
    campaigns: "Explore open campaigns",
    reports: "Read reports and transparency updates",
    external: "Opens the official destination in a new tab",
    trust: "Check that a destination belongs to the official organisation or platform before entering any information.",
    ledgerNote: "Gifts made on external destinations may not automatically update the figures shown on this website.",
    home: "Return to the website",
  },
} as const;

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  return {
    title: locale === "ar" ? "طرق التبرع" : "Ways to give",
    description: copy[locale].intro,
  };
}

function MethodIcon({ kind }: { kind: "bank" | "paypal" | "card" | "wallet" | "link" }) {
  const common = "h-6 w-6";
  if (kind === "bank") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={common} aria-hidden="true">
        <path d="m3 9 9-5 9 5M4 10h16M5.5 10v8m4.25-8v8m4.5-8v8m4.25-8v8M3 20h18M3 18h18" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "paypal") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={common} aria-hidden="true">
        <path d="M7 20 10 4h6.1a3.9 3.9 0 0 1 3.8 4.7l-.5 2.5a5 5 0 0 1-4.9 4h-4.1L9.5 20H7Z" strokeLinejoin="round" />
        <path d="m10 15.2 1.1-5.8h4.1a2.8 2.8 0 0 0 2.7-2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "card") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={common} aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="1.5" />
        <path d="M3 10h18M7 15h4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "wallet") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={common} aria-hidden="true">
        <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H19a2 2 0 0 1 2 2v11H5a2 2 0 0 1-2-2V7.5Z" strokeLinejoin="round" />
        <path d="M3.5 8H19m-1 5h3m-3 0a1 1 0 1 0 0 .01" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={common} aria-hidden="true">
      <path d="M10 13.5 8.5 15a3.2 3.2 0 0 1-4.5-4.5l3-3a3.2 3.2 0 0 1 4.5 0M14 10.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5l-3 3a3.2 3.2 0 0 1-4.5 0M8.5 15.5l7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function DonatePage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const ar = locale === "ar";
  const dict = getDictionary(locale);
  const text = copy[locale];
  const donationLinks = getSafeDonationLinks();

  return (
    <section className="relative isolate overflow-hidden bg-paper py-10 sm:py-14 lg:py-20">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[390px] bg-brand-800" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[390px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(130,163,196,.24),transparent_58%)]" />
      <Container width="narrow">
        <div className="mx-auto max-w-xl overflow-hidden border border-white/15 bg-white shadow-lift">
          <header data-surface="dark" className="bg-brand-800 px-6 pb-8 pt-8 text-center text-white sm:px-10 sm:pb-10 sm:pt-10">
            <div className="mx-auto grid h-[68px] w-[68px] place-items-center border border-white/20 bg-white/5">
              <LogoMark size="lg" tone="white" title={dict.org.name} />
            </div>
            <p className="mt-4 font-display text-sm font-semibold text-white">{dict.org.shortName}</p>
            <p className="mt-1 font-latin text-[9px] font-semibold uppercase tracking-[0.18em] text-white/60">{dict.org.nameLatin}</p>
            <div className="mx-auto mt-5 h-px w-12 bg-clay-400" />
            <p className="mt-5 text-kicker font-semibold uppercase tracking-[0.14em] text-sky-200">{text.eyebrow}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{text.title}</h1>
            <p className="mx-auto mt-3 max-w-md text-small leading-relaxed text-brand-100/80">{text.intro}</p>
          </header>

          <div className="px-5 py-6 sm:px-8 sm:py-8">
            <h2 className="mb-3 flex items-center gap-2 text-kicker font-semibold uppercase tracking-[0.12em] text-brand-700">
              <Heart className="h-4 w-4" />
              {text.methods}
            </h2>

            {donationLinks.length > 0 ? (
              <ul className="divide-y divide-rule border-y border-rule">
                {donationLinks.map((item, index) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      aria-label={`${ar ? item.title_ar : item.title_en}. ${text.external}`}
                      className="group flex min-h-[78px] items-center justify-between gap-4 py-4 transition-colors hover:bg-paper focus-visible:relative focus-visible:px-3"
                    >
                      <span className="flex min-w-0 items-center gap-4">
                        <span className="tabular w-6 shrink-0 text-micro font-semibold text-clay-500">{String(index + 1).padStart(2, "0")}</span>
                        <span className="grid h-11 w-11 shrink-0 place-items-center border border-rule bg-paper text-brand-700 transition-colors group-hover:border-brand-300 group-hover:bg-brand-50">
                          <MethodIcon kind={item.icon} />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink group-hover:text-brand-700">{ar ? item.title_ar : item.title_en}</span>
                          <span className="mt-0.5 block text-micro text-ink-muted">{ar ? item.description_ar : item.description_en}</span>
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand-600 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border border-rule bg-paper px-5 py-5 sm:px-6">
                <p className="font-semibold text-ink">{text.emptyTitle}</p>
                <p className="mt-2 text-small leading-relaxed text-ink-soft">{text.emptyBody}</p>
                <Link href={`/${locale}/contact`} className="btn-primary mt-5 w-full sm:w-auto">
                  {text.contact}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            )}

            <div className="mt-4 space-y-1 text-[11px] leading-relaxed text-ink-muted">
              <p>{text.trust}</p>
              <p>{text.ledgerNote}</p>
            </div>

            <nav aria-label={ar ? "روابط إضافية" : "More links"} className="mt-7 border-t border-rule pt-5">
              <ul className="grid gap-3 sm:grid-cols-2">
                <li>
                  <Link href={`/${locale}/campaigns`} className="group flex min-h-[54px] items-center justify-between gap-3 border border-rule px-4 py-3 text-small font-semibold text-ink transition-colors hover:border-brand-300 hover:text-brand-700">
                    {text.campaigns}
                    <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" />
                  </Link>
                </li>
                <li>
                  <Link href={`/${locale}/reports`} className="group flex min-h-[54px] items-center justify-between gap-3 border border-rule px-4 py-3 text-small font-semibold text-ink transition-colors hover:border-brand-300 hover:text-brand-700">
                    {text.reports}
                    <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" />
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="mt-6 border-t border-rule pt-4 text-center">
              <Link href={`/${locale}`} className="text-micro font-semibold text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-600">
                {text.home}
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
