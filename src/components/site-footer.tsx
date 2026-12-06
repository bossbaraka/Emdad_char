import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import { LogoMark } from "./logo";
import type { Locale } from "@/lib/locales";

/*
 * Institutional footer.
 *
 * Three registers, in descending weight:
 *  1. identity + the standing statement about what the organisation is;
 *  2. navigation, grouped by what a reader is trying to do;
 *  3. the legal line, which explicitly separates published documents from
 *     anything the organisation has not yet verified.
 *
 * There are no unverified social accounts here by design. The only outbound
 * links are the ones the organisation can evidence.
 */
export function SiteFooter({
  locale,
  dict,
  org,
}: {
  locale: Locale;
  dict: Dictionary;
  org: { email: string; phone: string; address: string };
}) {
  const ar = locale === "ar";

  const columns = [
    {
      title: ar ? "البرامج" : "Our work",
      links: [
        { href: `/${locale}/programs`, label: dict.nav.programs },
        { href: `/${locale}/projects`, label: dict.nav.projects },
        { href: `/${locale}/campaigns`, label: dict.nav.campaigns },
        { href: `/${locale}/impact`, label: dict.nav.impact },
        { href: `/${locale}/partners`, label: dict.nav.partners },
      ],
    },
    {
      title: ar ? "الوثائق" : "Documents",
      links: [
        { href: `/${locale}/reports`, label: dict.nav.reports },
        { href: `/${locale}/news`, label: dict.nav.news },
        { href: `/${locale}/about`, label: dict.nav.about },
        { href: `/${locale}/image-credits`, label: ar ? "مصادر الصور" : "Image credits" },
      ],
    },
    {
      title: ar ? "شارك" : "Take part",
      links: [
        { href: `/${locale}/donate`, label: dict.nav.donate },
        { href: `/${locale}/get-involved`, label: dict.getInvolved.volunteerTitle },
        { href: `/${locale}/get-involved#partner`, label: dict.getInvolved.partnerTitle },
        { href: `/${locale}/contact`, label: dict.nav.contact },
      ],
    },
  ];

  return (
    <footer data-surface="dark" className="bg-brand-800 text-brand-100">
      <div className="container-page py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <LogoMark size="sm" tone="white" />
              <span className="leading-tight">
                <span className="block font-display text-sm font-semibold text-white">{dict.org.shortName}</span>
                <span className="mt-0.5 block font-latin text-[9px] font-semibold uppercase tracking-[0.16em] text-white/70">
                  {dict.org.nameLatin}
                </span>
              </span>
            </div>
            <p className="mt-5 max-w-xs text-small leading-relaxed text-brand-100/70">
              {dict.org.mission}
            </p>
            <address className="mt-6 space-y-1.5 text-small not-italic text-brand-100/70">
              <p>{org.address}</p>
              {org.email ? (
                <p>
                  <a href={`mailto:${org.email}`} className="hover:text-white hover:underline">
                    {org.email}
                  </a>
                </p>
              ) : (
                <p className="text-brand-100/70">
                  {ar ? "يُضاف بريد المؤسسة عند اعتماده" : "Contact address pending"}
                </p>
              )}
              {org.phone && <p dir="ltr" className="tabular text-start">{org.phone}</p>}
            </address>
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-kicker font-semibold uppercase text-white/70">{col.title}</h2>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="text-small text-brand-100/85 underline-offset-4 hover:text-white hover:underline"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* Standing statement — the same in both languages, by design. */}
        <div className="mt-12 border-t border-white/15 pt-6">
          <p className="max-w-3xl text-[11px] leading-relaxed text-brand-100/70">
            {ar
              ? "تُنشَر في هذه البوابة أرقامٌ تُحسَب من سجلات التبرعات المؤكدة ومن الإنفاق المُطابَق مع الفواتير. وحيث لا يكون الرقم موثّقًا، تُصرَّح الصفحة بذلك بدل عرضه كنتيجة. والصور المستخدمة موثّقة المصدر في صفحة مصادر الصور، ولا تُعد دليلًا على تنفيذ نشاط بعينه."
              : "Figures on this site are computed from confirmed donation records and from expenditure reconciled against receipts. Where a figure is not yet verified, the page states that rather than presenting it as a result. Photographs are credited on the image credits page and do not document a specific programme activity."}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-white/15 pt-6 text-[11px] text-brand-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {dict.org.name}.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={`/${locale}/legal/privacy`} className="hover:text-white hover:underline">
              {dict.footer.privacy}
            </Link>
            <Link href={`/${locale}/legal/terms`} className="hover:text-white hover:underline">
              {dict.footer.terms}
            </Link>
            <Link href={`/${locale}/contact`} className="hover:text-white hover:underline">
              {dict.nav.contact}
            </Link>
            <Link
              href="/admin"
              className="text-brand-100/70 underline-offset-4 hover:text-white hover:underline"
              rel="nofollow"
            >
              {ar ? "دخول الموظفين" : "Staff access"}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
