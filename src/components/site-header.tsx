"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { ArrowRight, Menu } from "./icons";
import { LogoMark } from "./logo";

export function SiteHeader({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const other: Locale = locale === "ar" ? "en" : "ar";
  const swapped = pathname.replace(`/${locale}`, `/${other}`) || `/${other}`;

  const links = [
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/programs`, label: dict.nav.programs },
    { href: `/${locale}/projects`, label: dict.nav.projects },
    { href: `/${locale}/campaigns`, label: dict.nav.campaigns },
    { href: `/${locale}/impact`, label: dict.nav.impact },
    { href: `/${locale}/news`, label: dict.nav.news },
    { href: `/${locale}/get-involved`, label: dict.nav.getInvolved },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-200",
        scrolled ? "border-line bg-cream/95 backdrop-blur" : "border-transparent bg-cream",
      )}
    >
      <a href="#main" className="skip-link">
        {locale === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}
      </a>
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-3" aria-label={dict.org.name}>
          <LogoMark size="md" title={dict.org.name} />
          <span className="hidden leading-tight sm:block">
            <span className="block font-display text-[13px] font-bold text-brand-700">{dict.org.shortName}</span>
            <span className="block font-latin text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {dict.org.nameLatin}
            </span>
          </span>
        </Link>

        <nav aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-2 text-[13px] font-medium transition-colors",
                    isActive(link.href) ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:text-brand-700",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={swapped}
            className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-line/60"
            lang={other}
            aria-label={other === "ar" ? "التبديل إلى العربية" : "Switch to English"}
          >
            {dict.common.language}
          </Link>
          <Link href={`/${locale}/donate`} className="btn-primary btn-sm hidden sm:inline-flex">
            {dict.nav.donate}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? dict.common.close : dict.nav.home}
            className="grid h-10 w-10 place-items-center rounded-lg border border-line text-ink-soft lg:hidden"
          >
            <Menu />
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-line bg-cream lg:hidden">
          <nav className="container-page py-3" aria-label="Mobile navigation">
            <ul className="grid gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "block rounded-lg px-3 py-2.5 text-sm font-medium",
                      isActive(link.href) ? "bg-brand-50 text-brand-700" : "text-ink-soft",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <Link href={`/${locale}/donate`} className="btn-primary w-full">
                  {dict.nav.donate}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
