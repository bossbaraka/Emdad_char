"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Scroll-triggered reveal.
 *
 * Content is never hidden by default: the hidden state is applied only after
 * hydration confirms an IntersectionObserver exists and the visitor has not
 * asked for reduced motion. A failsafe timer reveals everything even if the
 * observer never fires, so copy can never get stuck invisible.
 *
 * The motion is a 10px rise over 480ms — the minimum that reads as "this block
 * has arrived" without making the page feel like it is performing.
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

    const rect = node.getBoundingClientRect();
    const onScreen = rect.top < window.innerHeight * 0.94 && rect.bottom >= 0;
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
      { threshold: 0.1, rootMargin: "0px 0px -4% 0px" },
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

/**
 * Reading progress.
 *
 * A 2px navy measure pinned to the top edge. It is intentionally a single flat
 * colour: a gradient here reads as decoration and competes with the masthead
 * rule directly beneath it.
 */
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
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
      <div
        className="h-full bg-brand-600 transition-[width] duration-150 ease-out"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}

/**
 * Page navigation controls, bottom corner.
 *
 * Two square, hairline-bordered targets — up and to the end of the document —
 * shown only once the reader has moved into the page. Squared rather than
 * circular so they match the rest of the interface's geometry.
 */
export function ScrollButtons({ labels }: { labels: { up: string; down?: string } }) {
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

  const downLabel = labels.down ?? "Go to end of page";

  return (
    <div
      className={cn(
        "no-print fixed bottom-5 z-30 flex flex-col overflow-hidden border border-rule bg-white/95 shadow-card backdrop-blur transition-opacity duration-200 end-5",
        state.show ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={labels.up}
        title={labels.up}
        className="grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
          <path d="M12 19V5M6 11l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span aria-hidden="true" className="h-px w-full bg-rule" />
      <button
        type="button"
        onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" })}
        aria-label={downLabel}
        title={downLabel}
        className="grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
          <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
