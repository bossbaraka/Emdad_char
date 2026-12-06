"use client";

import { useState } from "react";
import { FormSection, Field, FieldGrid, FormActions, inputClass } from "@/components/admin/form";

export interface ProgramFormValues {
  id?: string;
  titleEn: string; titleAr: string; descEn: string; descAr: string;
  objectivesEn: string; objectivesAr: string;
  sectorId: string; status: string; published: boolean;
}

export function ProgramForm({
  initial,
  sectors,
  canPublish,
}: {
  initial: ProgramFormValues;
  sectors: Array<{ id: string; name_en: string }>;
  canPublish: boolean;
}) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function update<K extends keyof ProgramFormValues>(key: K, value: ProgramFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(initial.id ? `/api/admin/programs/${initial.id}` : "/api/admin/programs", {
        method: initial.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Could not save");
      setMessage({ kind: "ok", text: "Saved." });
      if (!initial.id && data.id) window.location.href = `/admin/programs/${data.id}`;
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-2 xl:grid-cols-[1fr_17rem]">
      <div className="space-y-2">
        <FormSection index="01" title="Identity" description="A programme groups the projects that deliver it.">
          <FieldGrid>
            <Field id="pTitleEn" label="Title — English" required>
              <input id="pTitleEn" className={inputClass} value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </Field>
            <Field id="pTitleAr" label="Title — Arabic" required>
              <input id="pTitleAr" className={inputClass} dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </Field>
            <Field id="pDescEn" label="Description — English">
              <textarea id="pDescEn" rows={4} className={`${inputClass} resize-y`} value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </Field>
            <Field id="pDescAr" label="Description — Arabic">
              <textarea id="pDescAr" rows={4} className={`${inputClass} resize-y`} dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </Field>
          </FieldGrid>
        </FormSection>

        <FormSection
          index="02"
          title="Objectives"
          description="What this programme commits to change, stated so it can be reported against."
          footer="Objectives appear verbatim on the programme page. Avoid targets that cannot be measured from project reporting."
        >
          <FieldGrid>
            <Field id="pObjEn" label="Objectives — English">
              <textarea id="pObjEn" rows={5} className={`${inputClass} resize-y`} value={values.objectivesEn} onChange={(e) => update("objectivesEn", e.target.value)} />
            </Field>
            <Field id="pObjAr" label="Objectives — Arabic">
              <textarea id="pObjAr" rows={5} className={`${inputClass} resize-y`} dir="rtl" value={values.objectivesAr} onChange={(e) => update("objectivesAr", e.target.value)} />
            </Field>
          </FieldGrid>
        </FormSection>

        <FormSection index="03" title="Classification">
          <FieldGrid>
            <Field id="pSector" label="Sector">
              <select id="pSector" className={inputClass} value={values.sectorId} onChange={(e) => update("sectorId", e.target.value)}>
                <option value="">Unclassified</option>
                {sectors.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
              </select>
            </Field>
            <Field id="pStatus" label="Lifecycle status">
              <select id="pStatus" className={inputClass} value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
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
                  Your role cannot publish this record.
                </span>
              )}
            </span>
          </label>
        </FormSection>

        <div className="border border-[#DDE0DA] bg-white p-4">
          <FormActions
            saving={saving}
            label={initial.id ? "Save changes" : "Create programme"}
            cancelHref="/admin/programs"
            message={message}
          />
        </div>
      </aside>
    </form>
  );
}
