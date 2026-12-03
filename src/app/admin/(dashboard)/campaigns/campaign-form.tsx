"use client";

import { useState } from "react";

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

  return (
    <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Identity</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cTitleEn" className="label">Title (English) *</label>
              <input id="cTitleEn" className="field" value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="cTitleAr" className="label">Title (Arabic) *</label>
              <input id="cTitleAr" className="field" dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="cDescEn" className="label">Description (English)</label>
              <textarea id="cDescEn" rows={4} className="field resize-y" value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </div>
            <div>
              <label htmlFor="cDescAr" className="label">Description (Arabic)</label>
              <textarea id="cDescAr" rows={4} className="field resize-y" dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Fundraising</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cTarget" className="label">Target (minor units)</label>
              <input id="cTarget" type="number" min={0} className="field" value={values.target} onChange={(e) => update("target", Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="cDeadline" className="label">Deadline</label>
              <input id="cDeadline" type="date" className="field" value={values.deadline} onChange={(e) => update("deadline", e.target.value)} />
            </div>
            <div>
              <label htmlFor="cStatus" className="label">Status</label>
              <select id="cStatus" className="field" value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cProject" className="label">Linked project (optional)</label>
              <select id="cProject" className="field" value={values.projectId} onChange={(e) => update("projectId", e.target.value)}>
                <option value="">Independent campaign</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title_en}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
            Raised totals are computed from confirmed donations and are read-only here.
          </p>
        </div>
      </div>

      <aside className="space-y-5">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Appearance</h3>
          <label htmlFor="cImage" className="label">Campaign image URL</label>
          <input id="cImage" className="field" value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} placeholder="https://…" dir="ltr" />
        </div>
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          {message && (
            <p className={`mb-3 rounded-lg px-3 py-2 text-xs ${message.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`} role="status">
              {message.text}
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={saving}>{saving ? "Saving…" : "Save campaign"}</button>
          <a href="/admin/campaigns" className="btn-ghost mt-2 w-full">Cancel</a>
        </div>
      </aside>
    </form>
  );
}
