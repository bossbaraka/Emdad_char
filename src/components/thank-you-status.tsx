"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";

type Donation = { id: string; status: string; reference: string };

const labels: Record<string, { en: string; ar: string }> = {
  PENDING: { en: "Awaiting confirmation", ar: "بانتظار التأكيد" },
  SUCCEEDED: { en: "Confirmed", ar: "مؤكد" },
  FAILED: { en: "Failed", ar: "فشل" },
  REFUNDED: { en: "Refunded", ar: "مسترد" },
  PARTIALLY_REFUNDED: { en: "Partially refunded", ar: "مسترد جزئيًا" },
};

export function ThankYouStatus({ locale, dict, donationId }: { locale: Locale; dict: Dictionary; donationId: string }) {
  const [donation, setDonation] = useState<Donation | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      attempts += 1;
      try {
        const res = await fetch(`/api/donations/${encodeURIComponent(donationId)}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Donation status temporarily unavailable");
        const data = (await res.json()) as Donation;
        if (cancelled) return;
        setDonation(data);
        // Stop once the provider has spoken, or after ~40s of polling.
        if (data.status !== "PENDING" || attempts > 20) return;
      } catch {
        /* transient — retry */
      }
      if (!cancelled && attempts <= 20) timer = setTimeout(poll, 2000);
    }

    poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [donationId]);

  const status = donation?.status ?? "PENDING";
  const label = labels[status]?.[locale] ?? status;

  return (
    <div className="mt-8 rounded-xl2 border border-line bg-white p-5 text-start">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-ink">
          {status === "SUCCEEDED"
            ? dict.donate.successTitle
            : status === "FAILED"
              ? dict.donate.failedTitle
              : dict.donate.pendingTitle}
        </p>
        <span
          className={`pill ${
            status === "SUCCEEDED"
              ? "bg-emerald-100 text-emerald-800"
              : status === "FAILED"
                ? "bg-rose-100 text-rose-800"
                : "bg-amber-100 text-amber-800"
          }`}
        >
          {label}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        {status === "SUCCEEDED"
          ? dict.donate.successBody
          : status === "FAILED"
            ? dict.donate.failedBody
            : dict.donate.pendingBody}
      </p>
    </div>
  );
}
