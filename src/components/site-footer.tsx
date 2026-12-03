import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";

export function SiteFooter({
  locale,
  dict,
  org,
}: {
  locale: Locale;
  dict: Dictionary;
  org: { email: string; phone: string; address: string };
}) {
  const columns = [
    {
      title: dict.footer.about,
      links: [
        { href: `/${locale}/about`, label: dict.nav.about },
        { href: `/${locale}/programs`, label: dict.nav.programs },
        { href: `/${locale}/partners`, label: dict.nav.partners },
        { href: `/${locale}/reports`, label: dict.nav.reports },
      ],
    },
    {
      title: dict.footer.programs,
      links: [
        { href: `/${locale}/projects`, label: dict.nav.projects },
        { href: `/${locale}/campaigns`, label: dict.nav.campaigns },
        { href: `/${locale}/impact`, label: dict.nav.impact },
        { href: `/${locale}/news`, label: dict.nav.news },
      ],
    },
    {
      title: dict.footer.getInvolved,
      links: [
        { href: `/${locale}/donate`, label: dict.nav.donate },
        { href: `/${locale}/get-involved`, label: dict.getInvolved.volunteerTitle },
        { href: `/${locale}/get-involved#partner`, label: dict.getInvolved.partnerTitle },
        { href: `/${locale}/contact`, label: dict.nav.contact },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-brand-900 text-brand-100">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-base font-bold text-white">إ</span>
              <span className="text-sm font-bold text-white">{dict.org.name}</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-100/75">{dict.org.mission}</p>
            <address className="mt-5 space-y-1 text-sm not-italic text-brand-100/75">
              <p>{org.address}</p>
              <p>
                <a href={`mailto:${org.email}`} className="hover:text-white hover:underline">
                  {org.email}
                </a>
              </p>
              <p dir="ltr">{org.phone}</p>
            </address>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">{col.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="text-sm text-brand-100/80 hover:text-white hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-brand-100/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {dict.org.name}. {dict.footer.rights}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>{dict.footer.registration}</span>
            <Link href={`/${locale}/legal/privacy`} className="hover:text-white hover:underline">
              {dict.footer.privacy}
            </Link>
            <Link href={`/${locale}/legal/terms`} className="hover:text-white hover:underline">
              {dict.footer.terms}
            </Link>
            <Link href="/admin" className="hover:text-white hover:underline">
              {dict.nav.dashboard}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
