"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Confirmation dialog for actions that commit money or change access.
 *
 * A modal with a real heading, an explicit statement of what will happen, and
 * focus placed on the cancel action — the safe choice is the default, and the
 * consequence is written out rather than implied by a colour. Escape closes it,
 * focus returns to the trigger, and the confirm action states the effect in its
 * own label ("Verify spend", not "OK").
 */
export function ConfirmAction({
  triggerLabel,
  title,
  body,
  confirmLabel,
  tone = "primary",
  onConfirm,
  disabled,
  triggerClassName,
  role = "button",
}: {
  triggerLabel: string;
  title: string;
  body: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
  triggerClassName?: string;
  /** Use "menuitem" or "link" when the trigger sits inside a specific landmark. */
  role?: "button";
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setBusy(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role={role}
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={
          triggerClassName ??
          "border border-[#DDE0DA] px-2.5 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:border-brand-400 hover:text-brand-700 disabled:opacity-50"
        }
      >
        {triggerLabel}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-brand-900/40 px-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-body"
            className="w-full max-w-sm border border-[#DDE0DA] bg-white p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-[13px] font-semibold text-ink">{title}</h2>
            <p id="confirm-body" className="mt-1.5 text-[11.5px] leading-relaxed text-ink-muted">{body}</p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                onClick={close}
                className="border border-[#DDE0DA] px-3 py-1.5 text-[11.5px] font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                className={
                  tone === "danger"
                    ? "bg-rose-700 px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                    : "bg-brand-800 px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                }
              >
                {busy ? "Working…" : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
