import Link from "next/link";
import { cn } from "@/lib/cn";

/*
 * Shared primitives for the public site.
 *
 * These are deliberately few and low-level. Pages compose them into distinct
 * layouts; there is no universal "section with a header and three cards"
 * component, because every section on this site is allowed to be structured
 * around its own content.
 */

export function Container({
  children,
  className,
  width = "page",
}: {
  children: React.ReactNode;
  className?: string;
  width?: "page" | "narrow" | "wide";
}) {
  const widths = {
    page: "container-page",
    narrow: "container-narrow",
    wide: "container-page max-w-wide",
  } as const;
  return <div className={cn(widths[width], className)}>{children}</div>;
}

const sectionTone = {
  paper: "bg-paper text-ink",
  white: "bg-white text-ink",
  sand: "bg-sand text-ink",
  navy: "bg-brand-800 text-white",
  none: "",
  // Legacy aliases used by pages not yet restructured.
  cream: "bg-paper text-ink",
  brand: "bg-brand-800 text-white",
} as const;

export function Section({
  children,
  id,
  tone = "paper",
  rule = true,
  className,
}: {
  children: React.ReactNode;
  id?: string;
  tone?: keyof typeof sectionTone;
  /** Institutional sections open with a hairline. Full-bleed bands can opt out. */
  rule?: boolean;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-surface={tone === "navy" || tone === "brand" ? "dark" : undefined}
      className={cn(
        "section-pad",
        tone !== "none" && sectionTone[tone],
        rule && tone !== "none" && "border-t border-rule",
        (tone === "navy" || tone === "brand") && "border-brand-900/60",
        className,
      )}
    >
      {children}
    </section>
  );
}

/**
 * The numbered section opening used across the public site.
 *
 * `index` is a two-digit position within the page's running order, not a
 * decorative icon: it tells a reader where they are in a long editorial page
 * and it gives every section the same left edge to align against.
 */
export function SectionIntro({
  index,
  label,
  title,
  body,
  action,
  tone = "light",
  className,
}: {
  index?: string;
  label?: string;
  title: string;
  body?: string;
  action?: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {(index || label) && (
        <p
          className={cn(
            "kicker",
            tone === "dark" ? "text-sky-200" : "text-brand-600",
          )}
        >
          {index && (
            <span
              className={cn(
                "tabular pe-2.5 me-0.5 border-e",
                tone === "dark" ? "border-white/25 text-white/70" : "border-rule text-clay-400",
              )}
            >
              {index}
            </span>
          )}
          {label}
        </p>
      )}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className={cn("h2", tone === "dark" && "text-white")}>{title}</h2>
          {body && (
            <p className={cn("mt-4 text-lede", tone === "dark" ? "text-brand-100/80" : "text-ink-soft")}>
              {body}
            </p>
          )}
        </div>
        {action && <div className="shrink-0 pb-1">{action}</div>}
      </div>
    </div>
  );
}

/**
 * Legacy heading block, retained for pages that have not yet been restructured
 * into their own layout. New work should use `SectionIntro`.
 */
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
    <SectionIntro
      label={eyebrow}
      title={title}
      body={body}
      action={action}
      tone={tone}
      className={align === "center" ? "text-center items-center" : undefined}
    />
  );
}

/** A plain hairline with an optional inline label, for splitting records. */
export function Rule({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn("border-t border-rule", className)} />;
  return (
    <div className={cn("rule-label", className)}>
      <span>{label}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
    </div>
  );
}

const pillTones = {
  neutral: "bg-sand text-ink-soft",
  success: "bg-brand-50 text-brand-700",
  warning: "bg-ochre-50 text-ochre-700",
  danger: "bg-accent-50 text-accent-800",
  info: "bg-sky-50 text-brand-700",
  brand: "bg-brand-600 text-white",
  outline: "border border-rule text-ink-soft",
} as const;

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof pillTones;
  className?: string;
}) {
  return <span className={cn("pill", pillTones[tone], className)}>{children}</span>;
}

/**
 * A dot-and-word verification mark.
 *
 * Used wherever a figure is either reconciled or not: it replaces the previous
 * habit of printing an unverified number and hoping the reader reads a note.
 */
export function VerifyMark({ state }: { state: "verified" | "pending" }) {
  const label = state === "verified" ? "Verified" : "Awaiting verification";
  return (
    <span className={cn("verify", state === "verified" ? "verify-ok" : "verify-pending")}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", state === "verified" ? "bg-brand-600" : "bg-ochre-600")}
      />
      {label}
    </span>
  );
}

/**
 * Funding meter.
 *
 * A 3px rule, not a glossy bar: the number and the percentage carry the
 * meaning, the bar only gives it scale. Accessible as a labelled progressbar.
 */
export function ProgressBar({
  value,
  label,
  tone = "brand",
  className,
}: {
  value: number;
  label?: string;
  tone?: "brand" | "light";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Funding progress"}
      className={cn(
        "h-[3px] w-full overflow-hidden",
        tone === "light" ? "bg-white/20" : "bg-rule",
        className,
      )}
    >
      <div
        className={cn("h-full", tone === "light" ? "bg-white" : "bg-brand-600")}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-dashed border-rule bg-white px-6 py-14 text-center">
      {title && <p className="text-h4 font-semibold text-ink">{title}</p>}
      <p className={cn("text-small text-ink-muted", title && "mt-2")}>{children}</p>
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
  variant?: "primary" | "secondary" | "ghost" | "quiet";
  className?: string;
}) {
  const variants = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    ghost: "btn-ghost",
    quiet: "btn-quiet",
  } as const;
  return (
    <Link href={href} className={cn(variants[variant], className)}>
      {children}
    </Link>
  );
}

/**
 * A single verified figure with its basis.
 *
 * `basis` is not decoration: it states what the number is computed from, which
 * is the difference between an accountability page and a marketing page.
 */
export function Stat({
  value,
  label,
  basis,
  hint,
  tone = "light",
  size = "md",
}: {
  value: string;
  label: string;
  basis?: string;
  /** Legacy alias for `basis`. */
  hint?: string;
  tone?: "light" | "dark";
  size?: "md" | "lg";
}) {
  return (
    <div className={cn("border-t pt-3", tone === "dark" ? "border-white/25" : "border-ink/25")}>
      <dd
        className={cn(
          "tabular font-display font-semibold tracking-tight",
          size === "lg" ? "text-[2.25rem] leading-none sm:text-[2.75rem]" : "text-[1.6rem] leading-none",
          tone === "dark" ? "text-white" : "text-accent-600",
        )}
      >
        {value}
      </dd>
      <dt
        className={cn(
          "mt-2 text-micro font-semibold",
          tone === "dark" ? "text-white/85" : "text-brand-800",
        )}
      >
        {label}
      </dt>
      {(basis ?? hint) && (
        <p className={cn("mt-1 text-[11px] leading-snug", tone === "dark" ? "text-brand-100/70" : "text-ink-muted")}>
          {basis ?? hint}
        </p>
      )}
    </div>
  );
}

/** Intra-page breadcrumb. Always the first element of an interior page header. */
export function Breadcrumb({
  items,
}: {
  items: Array<{ href?: string; label: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-ink-muted">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2">
            {item.href ? (
              <Link href={item.href} className="hover:text-brand-700 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink-soft">
                {item.label}
              </span>
            )}
            {i < items.length - 1 && (
              <span aria-hidden="true" className="text-rule">
                /
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  kicker,
  title,
  lede,
  breadcrumb,
  meta,
  actions,
  children,
}: {
  kicker?: string;
  title: string;
  lede?: string;
  breadcrumb?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-rule bg-white">
      <Container className="pb-10 pt-8 sm:pb-14 sm:pt-10">
        {breadcrumb && <div className="mb-8">{breadcrumb}</div>}
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {kicker && <p className="kicker mb-4">{kicker}</p>}
            <h1 className="h1 max-w-3xl text-[2rem] sm:text-[2.5rem] lg:text-[3rem]">{title}</h1>
            {lede && <p className="lede mt-5 max-w-2xl">{lede}</p>}
          </div>
          {(meta || actions) && (
            <div className="flex flex-col justify-end gap-4 lg:col-span-4">
              {meta}
              {actions}
            </div>
          )}
        </div>
        {children}
      </Container>
    </header>
  );
}
