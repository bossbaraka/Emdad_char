import { cn } from "@/lib/cn";
import { LOGO_MARK_PATH, MARK_VIEWBOX } from "@/lib/logo";

type MarkSize = "sm" | "md" | "lg";

const markSizes: Record<MarkSize, string> = {
  sm: "h-7",
  md: "h-9",
  lg: "h-12",
};

/**
 * The Emdad mark on its own. `tone` maps to the identity sheet's two approved
 * treatments: navy artwork on light surfaces, white artwork on the navy surface.
 */
export function LogoMark({
  size = "md",
  tone = "navy",
  className,
  title,
}: {
  size?: MarkSize;
  tone?: "navy" | "white";
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn(
        markSizes[size],
        "w-auto shrink-0",
        tone === "white" ? "text-white" : "text-brand-600",
        className,
      )}
    >
      {title && <title>{title}</title>}
      <path d={LOGO_MARK_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/**
 * Full lockup: mark above the bilingual wordmark, matching the identity sheet's
 * stacked signature. Arabic sits on top in both locales because it is the
 * primary wordmark; the Latin line is the transliteration.
 */
export function LogoLockup({
  size = "md",
  tone = "navy",
  wordmark,
  className,
  tagline,
}: {
  size?: MarkSize;
  tone?: "navy" | "white";
  /** Arabic wordmark plus Latin transliteration, as on the identity sheet. */
  wordmark?: { arabic: string; latin: string; tagline?: string };
  className?: string;
  tagline?: string;
}) {
  const arabicTone = tone === "white" ? "text-white" : "text-brand-700";
  const latinTone = tone === "white" ? "text-white/80" : "text-ink-muted";

  return (
    <span
      className={cn(
        "inline-flex flex-col items-center text-center leading-none",
        className,
      )}
    >
      <LogoMark size={size} tone={tone} />
      {wordmark && (
        <span className="mt-2 flex flex-col items-center gap-1">
          <span
            className={cn(
              "font-display text-sm font-bold tracking-tight",
              arabicTone,
            )}
            lang="ar"
            dir="rtl"
          >
            {wordmark.arabic}
          </span>
          <span
            className={cn(
              "font-latin text-[8px] font-semibold uppercase leading-tight tracking-[0.16em]",
              latinTone,
            )}
          >
            {wordmark.latin}
          </span>
          {tagline && (
            <span
              className={cn(
                "font-latin mt-1 text-[8px] leading-tight tracking-wide",
                latinTone,
              )}
            >
              {tagline}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
