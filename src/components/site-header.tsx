"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { ArrowRight, Close, Menu } from "./icons";
import { LogoMark } from "./logo";

const copy = {
  en: {
    mainNav: "Main navigation",
    mobileNav: "Mobile navigation",
    skip: "Skip to content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    reports: "Reports",
    impact: "Impact",
    contact: "Contact",
    media: "Media enquiries",
    transparency: "Published documents",
    switchLabel: "العربية",
    switchAria: "Switch to Arabic",
  },
  ar: {
    mainNav: "التنقل الرئيسي",
    mobileNav: "التنقل على الجوال",
    skip: "تخطَّ إلى المحتوى",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
    reports: "التقارير",
    impact: "الأثر",
    contact: "تواصل",
    media: "للاستفسارات الإعلامية",
    transparency: "الوثائق المنشورة",
    switchLabel: "English",
    switchAria: "التبديل إلى الإنجليزية",
  },
};

export function SiteHeader({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const t = copy[locale];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  // A disclosure, not a route change: close on Escape and lock the page.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const other: Locale = locale === "ar" ? "en" : "ar";
  const swapped = pathname.replace(`/${locale}`, `/${other}`) || `/${other}`;

  // A deliberate two-tier map: what we do, what we publish, how to act.
  const primary = [
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/programs`, label: dict.nav.programs },
    { href: `/${locale}/projects`, label: dict.nav.projects },
    { href: `/${locale}/campaigns`, label: dict.nav.campaigns },
    { href: `/${locale}/impact`, label: dict.nav.impact },
    { href: `/${locale}/reports`, label: dict.nav.reports },
    { href: `/${locale}/news`, label: dict.nav.news },
  ];

  const secondary = [
    { href: `/${locale}/partners`, label: dict.nav.partners },
    { href: `/${locale}/get-involved`, label: dict.nav.getInvolved },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-paper transition-[box-shadow] duration-200",
        scrolled ? "shadow-[0_1px_0_0_var(--rule)]" : "",
      )}
    >
      <a href="#main" className="skip-link">{t.skip}</a>

      {/* Utility strip: published documents and language, above the masthead. */}
      <div className="hidden border-b border-rule/80 lg:block">
        <div className="container-page flex h-9 items-center justify-between text-[11px] text-ink-muted">
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-brand-600" />
            {t.transparency}
          </p>
          <nav aria-label={t.transparency} className="flex items-center gap-5">
            <Link href={`/${locale}/reports`} className="hover:text-brand-700 hover:underline">{t.reports}</Link>
            <Link href={`/${locale}/impact`} className="hover:text-brand-700 hover:underline">{t.impact}</Link>
            <Link href={`/${locale}/contact`} className="hover:text-brand-700 hover:underline">{t.contact}</Link>
            <span aria-hidden="true" className="h-3 w-px bg-rule" />
            <Link
              href={swapped}
              lang={other}
              aria-label={t.switchAria}
              className="font-semibold text-ink-soft hover:text-brand-700 hover:underline"
            >
              {t.switchLabel}
            </Link>
          </nav>
        </div>
      </div>

      <div className="container-page">
        <div className="flex h-[68px] items-center justify-between gap-6">
          <Link
            href={`/${locale}`}
            className="flex shrink-0 items-center gap-3"
            aria-label={dict.org.name}
          >
            <LogoMark size="md" title={dict.org.name} />
            <span className="leading-tight">
              <span className="block font-display text-[15px] font-semibold tracking-tight text-brand-800">
                {dict.org.shortName}
              </span>
              <span className="mt-0.5 block font-latin text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {dict.org.nameLatin}
              </span>
            </span>
          </Link>

          <nav aria-label={t.mainNav} className="hidden lg:block">
            <ul className="flex items-center gap-6">
              {primary.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "relative block py-2 text-small transition-colors",
                      isActive(link.href)
                        ? "font-semibold text-brand-800"
                        : "text-ink-soft hover:text-brand-700",
                    )}
                  >
                    {link.label}
                    {isActive(link.href) && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-brand-600"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={swapped}
              className="rounded-card px-2 py-1.5 text-micro font-semibold text-ink-soft hover:text-brand-700 lg:hidden"
              lang={other}
              aria-label={t.switchAria}
            >
              {t.switchLabel}
            </Link>
            <Link
              href={`/${locale}/donate`}
              className="btn-primary btn-sm hidden sm:inline-flex"
            >
              {dict.nav.donate}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? t.closeMenu : t.openMenu}
              className="grid h-10 w-10 place-items-center rounded-card border border-rule text-ink-soft hover:border-brand-600 hover:text-brand-700 lg:hidden"
            >
              {open ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Full-height disclosure panel rather than a cramped dropdown. */}
      {open && (
        <div
          ref={panelRef}
          id="mobile-nav"
          className="fixed inset-x-0 top-[68px] z-40 h-[calc(100dvh-68px)] overflow-y-auto border-t border-rule bg-paper lg:hidden"
        >
          <nav aria-label={t.mobileNav} className="container-page py-6">
            <ul className="divide-y divide-rule">
              {primary.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between py-3.5 text-h4",
                      isActive(link.href) ? "font-semibold text-brand-800" : "text-ink",
                    )}
                  >
                    {link.label}
                    <ArrowRight className="h-4 w-4 text-clay-400 rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-small text-ink-muted">
              {secondary.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-brand-700 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-7 grid gap-3">
              <Link href={`/${locale}/donate`} className="btn-primary w-full">
                {dict.nav.donate}
              </Link>
              <Link href={swapped} lang={other} className="btn-ghost w-full">
                {t.switchLabel}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
