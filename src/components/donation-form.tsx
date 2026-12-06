"use client";

import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { formatMoney } from "@/lib/money";

type Project = { id: string; title_en: string; title_ar: string };
type Campaign = { id: string; title_en: string; title_ar: string };

const PRESETS = [25, 50, 100, 250];

export function DonationForm({
  dict,
  locale,
  projects,
  campaigns,
  initialProjectId,
  initialCampaignId,
  paymentsEnabled,
}: {
  dict: Dictionary;
  locale: Locale;
  projects: Project[];
  campaigns: Campaign[];
  initialProjectId?: string;
  initialCampaignId?: string;
  paymentsEnabled: boolean;
}) {
  const initialCampaign = campaigns.find((c) => c.id === initialCampaignId);
  const [amount, setAmount] = useState<string>("100");
  const [custom, setCustom] = useState(false);
  const [designation, setDesignation] = useState<"GENERAL" | "PROJECT">(initialProjectId ? "PROJECT" : "GENERAL");
  const [projectId, setProjectId] = useState(initialProjectId ?? "");
  const [campaignId, setCampaignId] = useState(initialCampaignId ?? "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef<string | null>(null);

  const amountMinor = useMemo(() => {
    const parsed = Number.parseFloat(amount.replace(/,/g, ""));
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
  }, [amount]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (amountMinor < 500) {
      setError(dict.donate.errorAmount);
      return;
    }
    if (!anonymous && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(dict.donate.errorEmail);
      return;
    }
    if (designation === "PROJECT" && !projectId) {
      setError(dict.donate.errorProject);
      return;
    }

    if (!idempotencyKey.current) {
      idempotencyKey.current = globalThis.crypto?.randomUUID?.() ?? `don_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountMinor,
          currency: "USD",
          type: designation,
          projectId: designation === "PROJECT" ? projectId : null,
          campaignId: campaignId || null,
          donorName: anonymous ? null : name,
          donorEmail: anonymous ? null : email,
          anonymous,
          consent,
          locale,
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // A definitive rejection is safe to retry with a new idempotency key.
        idempotencyKey.current = null;
        throw new Error(data?.error?.message ?? dict.common.somethingWrong);
      }

      if (data.mode === "stripe" && data.url) {
        window.location.href = data.url;
        return;
      }

      setError(data.message ?? dict.donate.devModeBody);
      setSubmitting(false);
      idempotencyKey.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : dict.common.somethingWrong);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_340px]" noValidate>
      <div className="space-y-7">
        {/* Designation */}
        <fieldset className="card p-6">
          <legend className="mb-4 px-1 text-sm font-semibold text-ink">{dict.donate.designation}</legend>
          <div className="space-y-2.5">
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors",
                designation === "GENERAL" ? "border-brand-500 bg-brand-50/50" : "border-line hover:border-brand-300",
              )}
            >
              <input
                type="radio"
                name="designation"
                value="GENERAL"
                checked={designation === "GENERAL"}
                onChange={() => {
                  setDesignation("GENERAL");
                  setProjectId("");
                }}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              <span>
                <span className="block text-sm font-medium text-ink">{dict.donate.generalFund}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{dict.donate.allocationBody.slice(0, 90)}…</span>
              </span>
            </label>
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors",
                designation === "PROJECT" ? "border-brand-500 bg-brand-50/50" : "border-line hover:border-brand-300",
              )}
            >
              <input
                type="radio"
                name="designation"
                value="PROJECT"
                checked={designation === "PROJECT"}
                onChange={() => setDesignation("PROJECT")}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              <span className="flex-1">
                <span className="block text-sm font-medium text-ink">{dict.donate.projectSpecific}</span>
                {designation === "PROJECT" && (
                  <select
                    aria-label={dict.donate.selectProject}
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="field mt-2.5"
                  >
                    <option value="">{dict.donate.selectProject}</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {locale === "ar" ? project.title_ar : project.title_en}
                      </option>
                    ))}
                  </select>
                )}
              </span>
            </label>
          </div>

          {campaigns.length > 0 && (
            <div className="mt-5">
              <label htmlFor="campaign" className="label">
                {dict.nav.campaigns}
              </label>
              <select
                id="campaign"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="field"
              >
                <option value="">{dict.campaigns.general}</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {locale === "ar" ? campaign.title_ar : campaign.title_en}
                  </option>
                ))}
              </select>
            </div>
          )}
          {initialCampaign && (
            <p className="mt-3 text-xs text-brand-700">
              {locale === "ar" ? initialCampaign.title_ar : initialCampaign.title_en}
            </p>
          )}
        </fieldset>

        {/* Amount */}
        <fieldset className="card p-6">
          <legend className="mb-4 px-1 text-sm font-semibold text-ink">{dict.donate.amount}</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmount(String(preset));
                  setCustom(false);
                }}
                aria-pressed={!custom && amount === String(preset)}
                className={cn(
                  "rounded-lg border py-3 text-sm font-semibold transition-colors",
                  !custom && amount === String(preset)
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-line text-ink-soft hover:border-brand-300",
                )}
              >
                ${preset}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <label htmlFor="amount" className="label">
              {dict.donate.custom} (USD)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 grid w-10 place-items-center text-sm text-ink-muted start-0">
                $
              </span>
              <input
                id="amount"
                inputMode="decimal"
                value={custom ? amount : amount}
                onChange={(e) => {
                  setCustom(true);
                  setAmount(e.target.value.replace(/[^\d.]/g, ""));
                }}
                onFocus={() => setCustom(true)}
                className="field ps-9 text-base font-semibold"
                aria-describedby="amount-hint"
              />
            </div>
            <p id="amount-hint" className="mt-1 text-[11px] text-ink-muted">
              {dict.donate.monthlyNote}
            </p>
          </div>
        </fieldset>

        {/* Donor */}
        <fieldset className="card p-6">
          <legend className="mb-4 px-1 text-sm font-semibold text-ink">{dict.donate.name}</legend>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="donor-name" className="label">
                  {dict.donate.name}
                </label>
                <input
                  id="donor-name"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="field"
                  autoComplete="name"
                  disabled={anonymous}
                />
              </div>
              <div>
                <label htmlFor="donor-email" className="label">
                  {dict.donate.email} *
                </label>
                <input
                  id="donor-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  autoComplete="email"
                  dir="ltr"
                  required={!anonymous}
                  disabled={anonymous}
                  aria-describedby="email-hint"
                />
              </div>
            </div>
            <p id="email-hint" className="text-[11px] text-ink-muted">
              {dict.donate.subtitle}
            </p>
            <label className="flex items-start gap-2.5 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              {dict.donate.anonymous}
            </label>
            <label className="flex items-start gap-2.5 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              {dict.donate.consent}
            </label>
          </div>
        </fieldset>
      </div>

      {/* Summary */}
      <aside>
        <div className="card sticky top-24 p-6">
          <h2 className="text-sm font-semibold text-ink">{dict.donate.summary}</h2>
          <dl className="mt-4 space-y-3 border-b border-line pb-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">{dict.donate.amount}</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(amountMinor, "USD", locale)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">{dict.donate.designation}</dt>
              <dd className="text-end font-medium">
                {designation === "GENERAL"
                  ? dict.campaigns.general
                  : projects.find((p) => p.id === projectId)?.[locale === "ar" ? "title_ar" : "title_en"] ??
                    dict.donate.selectProject}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">{dict.donate.frequency}</dt>
              <dd className="font-medium">{dict.donate.oneTime}</dd>
            </div>
          </dl>

          {error && (
            <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary mt-5 w-full" disabled={submitting}>
            {submitting ? dict.common.loading : paymentsEnabled ? dict.donate.submit : dict.donate.devModeTitle}
          </button>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">{dict.donate.taxNote}</p>
        </div>
      </aside>
    </form>
  );
}
