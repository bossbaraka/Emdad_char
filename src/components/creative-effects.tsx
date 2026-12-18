"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";

/** Native-feeling inertial scrolling, with reduced-motion and touch safeguards. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
    });
    let frame = 0;
    const tick = (time: number) => {
      lenis.raf(time);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}

/** Aceternity-inspired cursor spotlight: restrained, decorative, and non-interactive. */
export function Spotlight({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-500);
  const y = useMotionValue(-500);
  const smoothX = useSpring(x, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(y, { stiffness: 120, damping: 24, mass: 0.5 });
  const background = useMotionTemplate`radial-gradient(360px circle at ${smoothX}px ${smoothY}px, rgba(39, 121, 103, 0.10), transparent 72%)`;

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const bounds = ref.current?.getBoundingClientRect();
      if (!bounds || event.clientY < bounds.top || event.clientY > bounds.bottom) return;
      x.set(event.clientX - bounds.left);
      y.set(event.clientY - bounds.top);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [x, y]);

  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 hidden overflow-hidden md:block ${className}`}
      style={{ background }}
      onPointerMove={(event) => {
        const bounds = ref.current?.getBoundingClientRect();
        if (!bounds) return;
        x.set(event.clientX - bounds.left);
        y.set(event.clientY - bounds.top);
      }}
    />
  );
}
