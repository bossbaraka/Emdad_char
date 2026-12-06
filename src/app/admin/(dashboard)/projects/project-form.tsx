"use client";

import { useState } from "react";

export interface ProjectFormValues {
  id?: string;
  titleEn: string; titleAr: string; descEn: string; descAr: string;
  sectorId: string; programId: string; location: string;
  startDate: string; endDate: string; status: string;
  targetBeneficiaries: number; budget: number; spent: number; progress: number;
  imageUrl: string; published: boolean;
}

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

  return (
    <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Identity</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="titleEn" className="label">Title (English) *</label>
              <input id="titleEn" className="field" value={values.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="titleAr" className="label">Title (Arabic) *</label>
              <input id="titleAr" className="field" dir="rtl" value={values.titleAr} onChange={(e) => update("titleAr", e.target.value)} required />
            </div>
            <div>
              <label htmlFor="descEn" className="label">Description (English)</label>
              <textarea id="descEn" rows={5} className="field resize-y" value={values.descEn} onChange={(e) => update("descEn", e.target.value)} />
            </div>
            <div>
              <label htmlFor="descAr" className="label">Description (Arabic)</label>
              <textarea id="descAr" rows={5} className="field resize-y" dir="rtl" value={values.descAr} onChange={(e) => update("descAr", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Classification</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sector" className="label">Sector</label>
              <select id="sector" className="field" value={values.sectorId} onChange={(e) => update("sectorId", e.target.value)}>
                <option value="">—</option>
                {sectors.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="program" className="label">Program</label>
              <select id="program" className="field" value={values.programId} onChange={(e) => update("programId", e.target.value)}>
                <option value="">—</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.title_en}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="location" className="label">Location</label>
              <input id="location" className="field" value={values.location} onChange={(e) => update("location", e.target.value)} />
            </div>
            <div>
              <label htmlFor="status" className="label">Status</label>
              <select id="status" className="field" value={values.status} onChange={(e) => update("status", e.target.value)}>
                {["DRAFT", "PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="startDate" className="label">Start date</label>
              <input id="startDate" type="date" className="field" value={values.startDate} onChange={(e) => update("startDate", e.target.value)} />
            </div>
            <div>
              <label htmlFor="endDate" className="label">End date</label>
              <input id="endDate" type="date" className="field" value={values.endDate} onChange={(e) => update("endDate", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-semibold text-ink">Indicators (USD)</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="target" className="label">Target beneficiaries</label>
              <input id="target" type="number" min={0} className="field" value={values.targetBeneficiaries} onChange={(e) => update("targetBeneficiaries", Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="progress" className="label">Progress %</label>
              <input id="progress" type="number" min={0} max={100} className="field" value={values.progress} onChange={(e) => update("progress", Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="budget" className="label">Budget (minor units)</label>
              <input id="budget" type="number" min={0} className="field" value={values.budget} onChange={(e) => update("budget", Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="spent" className="label">Reported spend (minor units)</label>
              <input id="spent" type="number" min={0} className="field" value={values.spent} onChange={(e) => update("spent", Number(e.target.value))} />
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
            Raised amounts are computed from confirmed donations and cannot be edited here. Changing reported spend clears finance verification until it is reviewed again.
          </p>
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
          <div className="mt-4">
            <label htmlFor="image" className="label">Featured image URL</label>
            <input id="image" className="field" value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} placeholder="https://…" dir="ltr" />
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          {message && (
            <p className={`mb-3 rounded-lg px-3 py-2 text-xs ${message.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`} role="status">
              {message.text}
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? "Saving…" : "Save project"}
          </button>
          <a href="/admin/projects" className="btn-ghost mt-2 w-full">Cancel</a>
        </div>
      </aside>
    </form>
  );
}
