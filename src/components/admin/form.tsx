"use client";

import { cn } from "@/lib/cn";

/*
 * Admin form primitives.
 *
 * Record editing is a task, not a page: numbered sections in a single column of
 * work, a sticky decision rail on the right, and one obvious save action. Nothing
 * here is decorative — the rules divide the form, the numbers tell you where you
 * are when scrolling a long record.
 */

export function FormSection({
  index,
  title,
  description,
  children,
  footer,
}: {
  index: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="border border-[#DDE0DA] bg-white">
      <div className="flex items-baseline gap-3 border-b border-[#DDE0DA] px-4 py-2.5">
        <span className="tabular font-mono text-[10px] text-ink-muted">{index}</span>
        <div>
          <h2 className="text-[12px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-muted">{description}</p>}
        </div>
      </div>
      <div className="space-y-3 px-4 py-4">{children}</div>
      {footer && <div className="border-t border-[#E8EAE5] px-4 py-2.5 text-[10.5px] leading-relaxed text-ink-muted">{footer}</div>}
    </section>
  );
}

export function Field({
  id,
  label,
  hint,
  required,
  children,
  span,
}: {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  span?: "full";
}) {
  return (
    <div className={span === "full" ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium text-ink-soft">
          {label}
          {required && <span className="ms-1 text-rose-700" aria-hidden="true">*</span>}
        </span>
        {hint && <span className="text-[10px] text-ink-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export const inputClass =
  "w-full border border-[#DDE0DA] bg-white px-2.5 py-1.5 text-[12.5px] text-ink placeholder:text-ink-muted/70 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-200";

export function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}

/** Single save action plus the state of the last attempt. */
export function FormActions({
  saving,
  label,
  cancelHref,
  message,
  secondary,
}: {
  saving: boolean;
  label: string;
  cancelHref: string;
  message: { kind: "ok" | "error"; text: string } | null;
  secondary?: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      {message && (
        <p
          role="status"
          className={cn(
            "border-s-2 px-2.5 py-2 text-[11px] leading-relaxed",
            message.kind === "ok"
              ? "border-brand-600 bg-brand-50 text-brand-800"
              : "border-rose-600 bg-rose-50 text-rose-900",
          )}
        >
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="w-full bg-brand-800 px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {saving ? "Saving…" : label}
      </button>
      <a
        href={cancelHref}
        className="block w-full border border-[#DDE0DA] px-3 py-1.5 text-center text-[11.5px] font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
      >
        Cancel
      </a>
      {secondary}
    </div>
  );
}
