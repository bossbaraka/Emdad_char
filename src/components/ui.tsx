import Link from "next/link";
import { cn } from "@/lib/cn";

export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("container-page", className)}>{children}</div>;
}

export function Section({
  children,
  className,
  id,
  tone = "cream",
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  tone?: "cream" | "white" | "brand" | "sand";
}) {
  const tones = {
    cream: "bg-cream",
    white: "bg-white",
    brand: "bg-brand-800 text-white",
    sand: "bg-[#f2ede3]",
  } as const;
  return (
    <section id={id} className={cn("py-16 sm:py-20 lg:py-24", tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  body,
  align = "start",
  action,
  tone = "light",
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  align?: "start" | "center";
  action?: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-4 sm:mb-12",
        align === "center" && "items-center text-center",
        action ? "sm:flex-row sm:items-end sm:justify-between" : undefined,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <p className={cn("eyebrow mb-3", tone === "dark" && "text-brand-200")}>{eyebrow}</p>}
        <h2 className={cn("h2", tone === "dark" ? "text-white" : "text-ink")}>{title}</h2>
        {body && <p className={cn("lede mt-4", tone === "dark" && "text-brand-100/85")}>{body}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info" | "brand";
}) {
  const tones = {
    neutral: "bg-line/70 text-ink-soft",
    success: "bg-emerald-100 text-emerald-800",
    warning: "bg-amber-100 text-amber-800",
    danger: "bg-rose-100 text-rose-800",
    info: "bg-sky-100 text-sky-800",
    brand: "bg-brand-50 text-brand-700",
  } as const;
  return <span className={cn("pill", tones[tone])}>{children}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Funding progress"}
      className="h-2 w-full overflow-hidden rounded-full bg-brand-50"
    >
      <div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <p className="text-sm text-ink-muted">{children}</p>
    </div>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  const variants = { primary: "btn-primary", secondary: "btn-secondary", ghost: "btn-ghost" } as const;
  return (
    <Link href={href} className={cn(variants[variant], className)}>
      {children}
    </Link>
  );
}

export function Stat({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div>
      <p className="font-display text-3xl leading-none tracking-tight sm:text-4xl">{value}</p>
      <p className="mt-2 text-sm font-semibold">{label}</p>
      {hint && <p className="mt-1 text-xs opacity-70">{hint}</p>}
    </div>
  );
}
