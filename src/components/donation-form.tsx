"use client";

import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { formatMoney } from "@/lib/money";

type Project = { id: string; title_en: string; title_ar: string };
type Campaign = { id: string; title_en: string; title_ar: string };

const PRESETS = [25, 50, 100, 250];

/*
 * Donation form.
 *
 * Structure follows the order a donor decides in: what the gift is for, how
 * much, then who it is from. Fieldsets are separated by rules rather than being
 * wrapped in separate rounded cards, so the form reads as one continuous
 * document with three sections instead of three floating panels.
 *
 * Every state (error, pending, test mode) is announced to assistive technology
 * and printed next to the control that caused it.
 */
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
  const ar = locale === "ar";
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
      idempotencyKey.current =
        globalThis.crypto?.randomUUID?.() ?? `don_${Date.now()}_${Math.random().toString(36).slice(2)}`;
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

      // No payment provider in this environment. The donation is recorded as
      // pending, so the honest next screen is the status page with its real
      // reference — not a dead end on the form.
      if (data.donationId) {
        window.location.href = `/${locale}/donate/thank-you?id=${encodeURIComponent(data.donationId)}${
          data.reference ? `&ref=${encodeURIComponent(data.reference)}` : ""
        }`;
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

  const designatedProject = projects.find((p) => p.id === projectId);

  return (
    <form onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-12" noValidate>
      <div>
        {/* ---------- 01 Designation ---------- */}
        <fieldset>
          <legend className="rule-label w-full">
            <span className="tabular pe-2.5 text-clay-400">01</span>
            {dict.donate.designation}
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
          </legend>

          <div className="mt-4 space-y-2">
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                designation === "GENERAL"
                  ? "border-brand-600 bg-brand-50/40"
                  : "border-rule hover:border-brand-300",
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
                <span className="block text-small font-semibold text-ink">{dict.donate.generalFund}</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-muted">
                  {ar
                    ? "يُخصَّص شهريًا بحسب أحدث تقييم للاحتياجات، وتُنشَر طريقة التوزيع."
                    : "Allocated monthly against the latest needs assessment; the split is published."}
                </span>
              </span>
            </label>

            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                designation === "PROJECT"
                  ? "border-brand-600 bg-brand-50/40"
                  : "border-rule hover:border-brand-300",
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
                <span className="block text-small font-semibold text-ink">{dict.donate.projectSpecific}</span>
                {designation === "PROJECT" && (
                  <select
                    aria-label={dict.donate.selectProject}
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="field mt-2.5"
                    aria-describedby="project-note"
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
          <p id="project-note" className="mt-2 text-[11px] leading-relaxed text-ink-muted">
            {dict.donate.allocationBody}
          </p>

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
          {initialCampaign && !campaignId && (
            <p className="mt-2 text-[11px] text-brand-700">
              {locale === "ar" ? initialCampaign.title_ar : initialCampaign.title_en}
            </p>
          )}
        </fieldset>

        {/* ---------- 02 Amount ---------- */}
        <fieldset className="mt-10">
          <legend className="rule-label w-full">
            <span className="tabular pe-2.5 text-clay-400">02</span>
            {dict.donate.amount}
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
          </legend>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                  "border py-3 text-small font-semibold tabular transition-colors",
                  !custom && amount === String(preset)
                    ? "border-brand-600 bg-brand-50 text-brand-800"
                    : "border-rule text-ink-soft hover:border-brand-400",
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
              <span className="pointer-events-none absolute inset-y-0 grid w-10 place-items-center text-small text-ink-muted start-0">
                $
              </span>
              <input
                id="amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  setCustom(true);
                  setAmount(e.target.value.replace(/[^\d.]/g, ""));
                }}
                onFocus={() => setCustom(true)}
                className="field ps-9 text-base font-semibold tabular"
                aria-describedby="amount-hint"
              />
            </div>
            <p id="amount-hint" className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
              {dict.donate.monthlyNote}
            </p>
          </div>
        </fieldset>

        {/* ---------- 03 Donor ---------- */}
        <fieldset className="mt-10">
          <legend className="rule-label w-full">
            <span className="tabular pe-2.5 text-clay-400">03</span>
            {ar ? "بيانات المتبرع" : "Donor details"}
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
          </legend>

          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="donor-name" className="label">{dict.donate.name}</label>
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
                  {dict.donate.email} <span className="text-clay-500" aria-hidden="true">*</span>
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
              {ar
                ? "نستخدم هذا العنوان لإرسال الإيصال فقط."
                : "Used only to send your receipt."}
            </p>

            <div className="space-y-2.5 border-t border-rule pt-4">
              <label className="flex items-start gap-2.5 text-small text-ink-soft">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span>
                  {dict.donate.anonymous}
                  <span className="mt-0.5 block text-[11px] text-ink-muted">
                    {ar
                      ? "يبقى البريد مطلوبًا لإصدار الإيصال."
                      : "An email address is still required to issue a receipt."}
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-small text-ink-soft">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                {dict.donate.consent}
              </label>
            </div>
          </div>
        </fieldset>

        {error && (
          <p className="mt-6 border-s-2 border-rose-600 bg-rose-50 px-3 py-2 text-small text-rose-900" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* ---------- Summary ---------- */}
      <aside>
        <div className="border border-ink/20 bg-paper p-5 lg:sticky lg:top-24">
          <h2 className="text-kicker font-semibold uppercase text-ink-muted">{dict.donate.summary}</h2>

          <dl className="mt-4 space-y-3 border-b border-rule pb-4 text-small">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-ink-muted">{dict.donate.amount}</dt>
              <dd className="tabular text-h4 font-semibold text-ink">{formatMoney(amountMinor, "USD", locale)}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="shrink-0 text-ink-muted">{dict.donate.frequency}</dt>
              <dd className="text-end font-medium">{dict.donate.oneTime}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="shrink-0 text-ink-muted">{dict.donate.designation}</dt>
              <dd className="text-end text-ink-soft">
                {designation === "GENERAL"
                  ? dict.campaigns.general
                  : designatedProject?.[locale === "ar" ? "title_ar" : "title_en"] ?? dict.donate.selectProject}
              </dd>
            </div>
          </dl>

          <button type="submit" className="btn-primary mt-5 w-full" disabled={submitting}>
            {submitting
              ? dict.common.loading
              : paymentsEnabled
                ? dict.donate.submit
                : dict.donate.devModeTitle}
          </button>

          <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">{dict.donate.taxNote}</p>
        </div>
      </aside>
    </form>
  );
}
