"use client";

import { useState } from "react";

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
    <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Identity</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pTitleEn" className="label">Title (English) *</label>
              <input id="pTitleEn" className="field" value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="pTitleAr" className="label">Title (Arabic) *</label>
              <input id="pTitleAr" className="field" dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="pDescEn" className="label">Description (English)</label>
              <textarea id="pDescEn" rows={4} className="field resize-y" value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </div>
            <div>
              <label htmlFor="pDescAr" className="label">Description (Arabic)</label>
              <textarea id="pDescAr" rows={4} className="field resize-y" dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Objectives</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pObjEn" className="label">Objectives (English)</label>
              <textarea id="pObjEn" rows={5} className="field resize-y" value={values.objectivesEn} onChange={(e) => update("objectivesEn", e.target.value)} />
            </div>
            <div>
              <label htmlFor="pObjAr" className="label">Objectives (Arabic)</label>
              <textarea id="pObjAr" rows={5} className="field resize-y" dir="rtl" value={values.objectivesAr} onChange={(e) => update("objectivesAr", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Classification</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pSector" className="label">Sector</label>
              <select id="pSector" className="field" value={values.sectorId} onChange={(e) => update("sectorId", e.target.value)}>
                <option value="">—</option>
                {sectors.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pStatus" className="label">Status</label>
              <select id="pStatus" className="field" value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-5">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Publication</h3>
          <label className="flex items-start gap-2.5 text-sm text-ink-soft">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-brand-600"
              checked={values.published}
              disabled={!canPublish}
              onChange={(e) => update("published", e.target.checked)}
            />
            <span>
              Published on public site
              {!canPublish && <span className="mt-1 block text-[11px] text-ink-muted">Requires projects.publish</span>}
            </span>
          </label>
        </div>
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          {message && (
            <p className={`mb-3 rounded-lg px-3 py-2 text-xs ${message.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`} role="status">
              {message.text}
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={saving}>{saving ? "Saving…" : "Save program"}</button>
          <a href="/admin/programs" className="btn-ghost mt-2 w-full">Cancel</a>
        </div>
      </aside>
    </form>
  );
}
