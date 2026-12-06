"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type HeroSlide = {
  id: string;
  image: string | null;
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  alt: string;
};

const AUTOPLAY_MS = 6500;

/**
 * Hero carousel.
 *
 * Accessibility and failure handling are the design constraints here:
 * - autoplay pauses on hover, on keyboard focus, when the tab is hidden, and
 *   permanently once the visitor takes manual control;
 * - it never starts at all under `prefers-reduced-motion`;
 * - it is a labelled region with real previous/next buttons and tab stops, and
 *   arrow keys work while focus is inside it;
 * - all slides are in the DOM, so the first paint has content even if JS fails.
 */
export function HeroCarousel({
  slides,
  locale,
}: {
  slides: HeroSlide[];
  locale: "ar" | "en";
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const regionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    setAutoplay(true);
  }, [slides.length]);

  const go = useCallback(
    (next: number) => {
      setIndex(((next % slides.length) + slides.length) % slides.length);
    },
    [slides.length],
  );

  const takeControl = useCallback(
    (next: number) => {
      setPaused(true);
      setAutoplay(false);
      go(next);
    },
    [go],
  );

  useEffect(() => {
    if (!autoplay || paused || slides.length < 2) return;
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((current) => (current + 1) % slides.length);
    }, AUTOPLAY_MS);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [autoplay, paused, slides.length]);

  if (slides.length === 0) return null;

  return (
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={
        locale === "ar"
          ? "أبرز البرامج والحملات"
          : "Featured programmes and campaigns"
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft")
          takeControl(locale === "ar" ? index + 1 : index - 1);
        if (event.key === "ArrowRight")
          takeControl(locale === "ar" ? index - 1 : index + 1);
      }}
      // Programmatically focusable so the region can own arrow keys without
      // adding an extra tab stop to the page.
      tabIndex={-1}
      className="relative focus:outline-none"
    >
      {/* Slides are stacked so the tallest one sets the height and nothing jumps. */}
      <div className="grid">
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${slides.length}`}
              aria-hidden={!active}
              className={cn(
                "relative col-start-1 row-start-1 overflow-hidden rounded-xl2 ring-1 ring-white/15 transition-opacity duration-700 ease-out",
                active ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              {/* Each slide is its own positioned panel, so the artwork stays
                  inside the card instead of bleeding across the hero. */}
              {slide.image && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={active ? slide.alt : ""}
                    aria-hidden={!active}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/85 to-brand-900/45" />
                </>
              )}
              <div
                className={cn(
                  "relative flex min-h-[15rem] max-w-xl flex-col justify-end p-5 sm:min-h-[16rem] sm:p-6",
                )}
              >
                <p className="eyebrow mb-2 text-brand-200">{slide.eyebrow}</p>
                <p className="font-display text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
                  {slide.title}
                </p>
                <p className="mt-2 line-clamp-2 max-w-lg text-sm leading-relaxed text-brand-100/85">
                  {slide.body}
                </p>
                <Link
                  href={slide.href}
                  tabIndex={active ? 0 : -1}
                  className="mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-white underline decoration-white/40 decoration-1 underline-offset-4 transition-colors hover:decoration-white"
                >
                  {slide.cta}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4 w-4 rtl:rotate-180"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <div className="mt-10 flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => takeControl(index - 1)}
              aria-label={
                locale === "ar" ? "الشريحة السابقة" : "Previous slide"
              }
              className="grid h-9 w-9 place-items-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-white/60 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              >
                <path
                  d="M15 6l-6 6 6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => takeControl(index + 1)}
              aria-label={locale === "ar" ? "الشريحة التالية" : "Next slide"}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-white/60 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              >
                <path
                  d="M9 6l6 6-6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div
            className="flex items-center gap-1"
            role="tablist"
            aria-label={locale === "ar" ? "الشرائح" : "Slides"}
          >
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${i + 1}`}
                onClick={() => takeControl(i)}
                className="group grid h-8 place-items-center px-1.5"
              >
                <span
                  className={cn(
                    "block h-[3px] rounded-full transition-all duration-300",
                    i === index
                      ? "w-9 bg-white"
                      : "w-4 bg-white/35 group-hover:bg-white/60",
                  )}
                />
              </button>
            ))}
          </div>

          {autoplay && !paused && (
            <span className="text-[11px] text-white/45" aria-hidden="true">
              {locale === "ar" ? "تشغيل تلقائي" : "Autoplay"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Horizontally scrollable card rail with paddle buttons.
 *
 * Native scrolling is kept (works with touch, trackpads, keyboard and screen
 * readers); the buttons just nudge `scrollBy` in the correct direction. Scroll
 * direction is read from the DOM, so RTL rails move the way the user expects.
 */
export function CardRail({
  children,
  labels,
  className,
}: {
  children: React.ReactNode;
  labels: { prev: string; next: string };
  className?: string;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      const rtl = getComputedStyle(rail).direction === "rtl";
      const { scrollLeft, scrollWidth, clientWidth } = rail;
      // In RTL, Chrome/Firefox report scrollLeft as 0 → -(scrollWidth - clientWidth).
      const offset = rtl ? Math.abs(scrollLeft) : scrollLeft;
      setEdges({
        start: offset < 8,
        end: offset + clientWidth >= scrollWidth - 8,
      });
    };
    measure();
    rail.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => {
      rail.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);

  const nudge = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    const rtl = getComputedStyle(rail).direction === "rtl";
    const amount =
      Math.round(rail.clientWidth * 0.82) * direction * (rtl ? -1 : 1);
    rail.scrollBy({ left: amount, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={railRef}
        className={cn(
          "no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scroll-padding-inline:1rem]",
          className,
        )}
      >
        {children}
      </div>

      <div className="mt-5 hidden items-center justify-end gap-2 sm:flex">
        <button
          type="button"
          onClick={() => nudge(-1)}
          disabled={edges.start}
          aria-label={labels.prev}
          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700 disabled:opacity-35"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            className="h-4 w-4 rtl:rotate-180"
            aria-hidden="true"
          >
            <path
              d="M15 6l-6 6 6 6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => nudge(1)}
          disabled={edges.end}
          aria-label={labels.next}
          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700 disabled:opacity-35"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            className="h-4 w-4 rtl:rotate-180"
            aria-hidden="true"
          >
            <path
              d="M9 6l6 6-6 6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
