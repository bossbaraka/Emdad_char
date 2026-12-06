"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/money";

type Project = {
  id: string;
  title_en: string;
  title_ar: string;
  spent: number;
  verified_spent: number;
};

export function SpendVerification({ projects }: { projects: Project[] }) {
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function verify(project: Project) {
    const raw = amounts[project.id] ?? String(project.spent);
    const spent = Number(raw);
    if (!Number.isSafeInteger(spent) || spent < 0) {
      setMessage({ kind: "error", text: "Enter a valid non-negative amount in minor units." });
      return;
    }

    setPending(project.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(project.id)}/spend`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Could not verify spend");
      setMessage({ kind: "ok", text: `${project.title_en}: spend verified.` });
      window.location.reload();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not verify spend" });
    } finally {
      setPending(null);
    }
  }

  if (projects.length === 0) return null;

  return (
    <section className="mb-6 rounded-xl2 border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Finance verification</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Only this action publishes spend as verified. Project edits clear verification automatically.
          </p>
        </div>
        {message && (
          <p role="status" className={`text-xs font-medium ${message.kind === "ok" ? "text-emerald-700" : "text-rose-700"}`}>
            {message.text}
          </p>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-linen text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-3 py-2 text-start font-semibold">Project</th>
              <th className="px-3 py-2 text-start font-semibold">Status</th>
              <th className="px-3 py-2 text-start font-semibold">Amount (minor units)</th>
              <th className="px-3 py-2 text-end font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {projects.map((project) => (
              <tr key={project.id}>
                <td className="px-3 py-3">
                  <p className="font-medium text-ink">{project.title_en}</p>
                  <p className="text-[11px] text-ink-muted">{project.title_ar}</p>
                </td>
                <td className="px-3 py-3">
                  <span className={`pill ${project.verified_spent ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {project.verified_spent ? "Verified" : "Awaiting verification"}
                  </span>
                  <p className="mt-1 text-[11px] text-ink-muted">{formatMoney(project.spent, "USD", "en")}</p>
                </td>
                <td className="px-3 py-3">
                  <input
                    className="field h-9 max-w-[220px] font-mono text-xs"
                    inputMode="numeric"
                    value={amounts[project.id] ?? String(project.spent)}
                    onChange={(event) => setAmounts((current) => ({ ...current, [project.id]: event.target.value }))}
                    aria-label={`Verified spend for ${project.title_en}`}
                  />
                </td>
                <td className="px-3 py-3 text-end">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={pending === project.id}
                    onClick={() => verify(project)}
                  >
                    {pending === project.id ? "Verifying…" : "Verify spend"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
