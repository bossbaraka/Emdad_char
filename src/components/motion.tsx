"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Scroll-triggered reveal.
 *
 * Content is never hidden by default: the hidden state is applied only after
 * hydration confirms an IntersectionObserver exists and the visitor has not
 * asked for reduced motion. A failsafe timer reveals everything even if the
 * observer never fires, so copy can't get stuck invisible.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  /** Stagger in milliseconds. */
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    // Check synchronously whether the node is already on screen, then arm the
    // hidden state. Above-the-fold content therefore never flashes out.
    const rect = node.getBoundingClientRect();
    // `bottom >= 0` rather than `> 0`: an element that is exactly at the
    // viewport edge (or reported with zero height, as in jsdom) must not be
    // mistaken for one that is scrolled away, or copy would start hidden.
    const onScreen = rect.top < window.innerHeight * 0.92 && rect.bottom >= 0;
    if (onScreen) {
      setVisible(true);
      return;
    }
    setArmed(true);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(node);

    const failsafe = window.setTimeout(() => setVisible(true), 2000);
    return () => {
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={cn(armed && "reveal", visible && "is-visible", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

/** Thin reading-progress bar pinned under the top edge of the viewport. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 8 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]"
    >
      <div
        className="h-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800 transition-[width] duration-150 ease-out"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}

const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
const scrollToBottom = () =>
  window.scrollTo({
    top: document.documentElement.scrollHeight,
    behavior: "smooth",
  });

/**
 * Floating scroll controls. Appears once the visitor has moved down, offers an
 * explicit way back up and a jump to the end of the page, and fades away again
 * at the very top so it never competes with the hero.
 */
export function ScrollButtons({
  labels,
}: {
  labels: { up: string; down: string };
}) {
  const [state, setState] = useState({ show: false, atBottom: false });

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const y = window.scrollY;
      const atBottom = y + window.innerHeight >= doc.scrollHeight - 120;
      setState({ show: y > 420, atBottom });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      className={cn(
        "fixed bottom-5 z-40 flex flex-col overflow-hidden rounded-full border border-line bg-white/95 shadow-lift backdrop-blur transition-all duration-300 end-5",
        state.show
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={labels.up}
        title={labels.up}
        className="grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            d="M12 19V5M6 11l6-6 6 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span aria-hidden="true" className="h-px w-full bg-line" />
      <button
        type="button"
        onClick={scrollToBottom}
        aria-label={labels.down}
        title={labels.down}
        className="grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            d="M12 5v14M6 13l6 6 6-6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

/** Gentle "keep scrolling" cue for the bottom of the hero. */
export function ScrollHint({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="group mt-10 inline-flex items-center gap-3 text-xs font-medium text-white/70 transition-colors hover:text-white"
    >
      <span className="grid h-9 w-9 place-items-center rounded-full border border-white/25 transition-colors group-hover:border-white/60">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          className="h-4 w-4 scroll-nudge"
          aria-hidden="true"
        >
          <path
            d="M12 5v14M6 13l6 6 6-6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {label}
    </a>
  );
}
