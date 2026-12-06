"use client";

import { useState } from "react";
import { FormSection, Field, FieldGrid, FormActions, inputClass } from "@/components/admin/form";

export interface ProjectFormValues {
  id?: string;
  titleEn: string; titleAr: string; descEn: string; descAr: string;
  sectorId: string; programId: string; location: string;
  startDate: string; endDate: string; status: string;
  targetBeneficiaries: number; budget: number; spent: number; progress: number;
  imageUrl: string; published: boolean;
}

/*
 * Project editor.
 *
 * Fields are grouped by the decision they belong to — what this is, where it sits
 * in the programme structure, what it claims with numbers, who may see it — and
 * the numeric section states plainly which figures are computed rather than
 * typed, so nobody tries to "correct" raised income by hand.
 */
export function ProjectForm({
  initial,
  sectors,
  programs,
  canPublish,
}: {
  initial: ProjectFormValues;
  sectors: Array<{ id: string; name_en: string }>;
  programs: Array<{ id: string; title_en: string }>;
  canPublish: boolean;
}) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function update<K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(initial.id ? `/api/admin/projects/${initial.id}` : "/api/admin/projects", {
        method: initial.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Could not save");
      setMessage({ kind: "ok", text: "Saved." });
      if (!initial.id && data.id) window.location.href = `/admin/projects/${data.id}`;
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  }

  const budgetUsd = (values.budget / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
  const spentUsd = (values.spent / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });

  return (
    <form onSubmit={onSubmit} className="grid gap-2 xl:grid-cols-[1fr_17rem]">
      <div className="space-y-2">
        <FormSection
          index="01"
          title="Identity"
          description="Both languages are required. The Arabic title appears first on Arabic pages."
        >
          <FieldGrid>
            <Field id="titleEn" label="Title — English" required>
              <input id="titleEn" className={inputClass} value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </Field>
            <Field id="titleAr" label="Title — Arabic" required>
              <input id="titleAr" className={inputClass} dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </Field>
            <Field id="descEn" label="Description — English">
              <textarea id="descEn" rows={5} className={`${inputClass} resize-y`} value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </Field>
            <Field id="descAr" label="Description — Arabic">
              <textarea id="descAr" rows={5} className={`${inputClass} resize-y`} dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </Field>
          </FieldGrid>
        </FormSection>

        <FormSection
          index="02"
          title="Placement"
          description="Sector and programme determine where this project is listed on the public site."
        >
          <FieldGrid>
            <Field id="sector" label="Sector">
              <select id="sector" className={inputClass} value={values.sectorId} onChange={(e) => update("sectorId", e.target.value)}>
                <option value="">Unclassified</option>
                {sectors.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
              </select>
            </Field>
            <Field id="program" label="Programme">
              <select id="program" className={inputClass} value={values.programId} onChange={(e) => update("programId", e.target.value)}>
                <option value="">Standalone</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.title_en}</option>)}
              </select>
            </Field>
            <Field id="location" label="Location">
              <input id="location" className={inputClass} value={values.location} onChange={(e) => update("location", e.target.value)} />
            </Field>
            <Field id="status" label="Lifecycle status">
              <select id="status" className={inputClass} value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
              </select>
            </Field>
            <Field id="startDate" label="Start date">
              <input id="startDate" type="date" className={inputClass} value={values.startDate} onChange={(e) => update("startDate", e.target.value)} />
            </Field>
            <Field id="endDate" label="End date">
              <input id="endDate" type="date" className={inputClass} value={values.endDate} onChange={(e) => update("endDate", e.target.value)} />
            </Field>
          </FieldGrid>
        </FormSection>

        <FormSection
          index="03"
          title="Indicators"
          description="Amounts are stored in USD minor units and displayed as dollars."
          footer="Raised income is computed from confirmed donations and cannot be typed here. Editing reported spend clears the finance verification flag until the figure is reviewed again."
        >
          <FieldGrid>
            <Field id="target" label="Target beneficiaries" hint="households">
              <input id="target" type="number" min={0} className={inputClass} value={values.targetBeneficiaries} onChange={(e) => update("targetBeneficiaries", Number(e.target.value))} />
            </Field>
            <Field id="progress" label="Progress" hint="percent complete">
              <input id="progress" type="number" min={0} max={100} className={inputClass} value={values.progress} onChange={(e) => update("progress", Number(e.target.value))} />
            </Field>
            <Field id="budget" label="Budget" hint={`≈ $${budgetUsd}`}>
              <input id="budget" type="number" min={0} className={`${inputClass} tabular`} value={values.budget} onChange={(e) => update("budget", Number(e.target.value))} />
            </Field>
            <Field id="spent" label="Reported spend" hint={`≈ $${spentUsd}`}>
              <input id="spent" type="number" min={0} className={`${inputClass} tabular`} value={values.spent} onChange={(e) => update("spent", Number(e.target.value))} />
            </Field>
          </FieldGrid>
        </FormSection>
      </div>

      <aside className="space-y-2 self-start xl:sticky xl:top-[4.5rem]">
        <FormSection index="04" title="Publication">
          <label className="flex items-start gap-2.5 text-[11.5px] text-ink-soft">
            <input
              type="checkbox"
              className="mt-0.5 h-3.5 w-3.5 accent-brand-700"
              checked={values.published}
              disabled={!canPublish}
              onChange={(e) => update("published", e.target.checked)}
            />
            <span>
              Visible on the public site
              {!canPublish && (
                <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-muted">
                  Your role cannot publish. Save as a draft and ask an approver.
                </span>
              )}
            </span>
          </label>
          <Field id="image" label="Featured image URL" hint="optional">
            <input id="image" className={inputClass} value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} placeholder="https://…" dir="ltr" />
          </Field>
        </FormSection>

        <div className="border border-[#DDE0DA] bg-white p-4">
          <FormActions
            saving={saving}
            label={initial.id ? "Save changes" : "Create project"}
            cancelHref="/admin/projects"
            message={message}
          />
          <p className="mt-2 text-[10px] leading-relaxed text-ink-muted">
            Every change is attributed to your account in the audit log.
          </p>
        </div>
      </aside>
    </form>
  );
}
