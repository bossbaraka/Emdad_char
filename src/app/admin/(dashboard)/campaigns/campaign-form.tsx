"use client";

import { useState } from "react";
import { FormSection, Field, FieldGrid, FormActions, inputClass } from "@/components/admin/form";

export interface CampaignFormValues {
  id?: string;
  titleEn: string; titleAr: string; descEn: string; descAr: string;
  target: number; deadline: string; status: string; projectId: string; imageUrl: string;
}

export function CampaignForm({
  initial,
  projects,
}: {
  initial: CampaignFormValues;
  projects: Array<{ id: string; title_en: string }>;
}) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function update<K extends keyof CampaignFormValues>(key: K, value: CampaignFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(initial.id ? `/api/admin/campaigns/${initial.id}` : "/api/admin/campaigns", {
        method: initial.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Could not save");
      setMessage({ kind: "ok", text: "Saved." });
      if (!initial.id && data.id) window.location.href = `/admin/campaigns/${data.id}`;
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  }

  const targetUsd = (values.target / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });

  return (
    <form onSubmit={onSubmit} className="grid gap-2 xl:grid-cols-[1fr_17rem]">
      <div className="space-y-2">
        <FormSection index="01" title="Identity" description="The public title of the appeal in both languages.">
          <FieldGrid>
            <Field id="cTitleEn" label="Title — English" required>
              <input id="cTitleEn" className={inputClass} value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </Field>
            <Field id="cTitleAr" label="Title — Arabic" required>
              <input id="cTitleAr" className={inputClass} dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </Field>
            <Field id="cDescEn" label="Description — English">
              <textarea id="cDescEn" rows={4} className={`${inputClass} resize-y`} value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </Field>
            <Field id="cDescAr" label="Description — Arabic">
              <textarea id="cDescAr" rows={4} className={`${inputClass} resize-y`} dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </Field>
          </FieldGrid>
        </FormSection>

        <FormSection
          index="02"
          title="Fundraising"
          description="Target, deadline and the project this appeal funds."
          footer="Raised totals are computed from confirmed donations and are read-only here. A target change is visible on the public page immediately — announce it before editing."
        >
          <FieldGrid>
            <Field id="cTarget" label="Target" hint={`≈ $${targetUsd}`}>
              <input id="cTarget" type="number" min={0} className={`${inputClass} tabular`} value={values.target} onChange={(e) => update("target", Number(e.target.value))} />
            </Field>
            <Field id="cDeadline" label="Deadline" hint="optional">
              <input id="cDeadline" type="date" className={inputClass} value={values.deadline} onChange={(e) => update("deadline", e.target.value)} />
            </Field>
            <Field id="cStatus" label="Lifecycle status">
              <select id="cStatus" className={inputClass} value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field id="cProject" label="Linked project" hint="optional">
              <select id="cProject" className={inputClass} value={values.projectId} onChange={(e) => update("projectId", e.target.value)}>
                <option value="">Independent appeal</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title_en}</option>)}
              </select>
            </Field>
          </FieldGrid>
        </FormSection>
      </div>

      <aside className="space-y-2 self-start xl:sticky xl:top-[4.5rem]">
        <FormSection index="03" title="Appearance">
          <Field id="cImage" label="Campaign image URL" hint="optional">
            <input id="cImage" className={inputClass} value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} placeholder="https://…" dir="ltr" />
          </Field>
          <p className="text-[10px] leading-relaxed text-ink-muted">
            Only use an image whose rights and consent position are recorded in the media library.
          </p>
        </FormSection>

        <div className="border border-[#DDE0DA] bg-white p-4">
          <FormActions
            saving={saving}
            label={initial.id ? "Save changes" : "Create campaign"}
            cancelHref="/admin/campaigns"
            message={message}
          />
        </div>
      </aside>
    </form>
  );
}
