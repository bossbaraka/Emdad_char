"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/money";
import { ConfirmAction } from "./confirm";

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
    <section className="border border-[#DDE0DA] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#DDE0DA] px-4 py-2.5">
        <div>
          <h2 className="text-[12px] font-semibold text-ink">Finance verification</h2>
          <p className="mt-0.5 text-[10.5px] text-ink-muted">
            Only this action publishes spend as verified. Project edits clear verification automatically.
          </p>
        </div>
        {message && (
          <p role="status" className={`border-s-2 px-2 py-1 text-[10.5px] font-medium ${message.kind === "ok" ? "border-brand-600 bg-brand-50 text-brand-800" : "border-rose-600 bg-rose-50 text-rose-900"}`}>
            {message.text}
          </p>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#F8F9F7]">
              <th scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Project</th>
              <th scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Verification</th>
              <th scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Confirmed amount</th>
              <th scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-end text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAE5]">
            {projects.map((project) => (
              <tr key={project.id}>
                <td className="px-4 py-2">
                  <p className="font-medium text-ink">{project.title_en}</p>
                  <p className="text-[10.5px] text-ink-muted" dir="rtl">{project.title_ar}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-2">
                  <span
                    className={`inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset ${
                      project.verified_spent
                        ? "bg-brand-50 text-brand-700 ring-brand-100"
                        : "bg-ochre-50 text-ochre-700 ring-ochre-100"
                    }`}
                  >
                    {project.verified_spent ? "Verified" : "Awaiting verification"}
                  </span>
                  <p className="tabular mt-1 text-[10.5px] text-ink-muted">{formatMoney(project.spent, "USD", "en")}</p>
                </td>
                <td className="px-4 py-2">
                  <input
                    className="tabular h-7 w-40 border border-[#DDE0DA] bg-white px-2 font-mono text-[11px] text-ink focus:border-brand-500 focus:outline-none"
                    inputMode="numeric"
                    value={amounts[project.id] ?? String(project.spent)}
                    onChange={(event) => setAmounts((current) => ({ ...current, [project.id]: event.target.value }))}
                    aria-label={`Verified spend for ${project.title_en}`}
                  />
                </td>
                <td className="px-4 py-2 text-end">
                  <ConfirmAction
                    triggerLabel={pending === project.id ? "Verifying…" : "Verify spend"}
                    title={`Verify ${formatMoney(Number(amounts[project.id] ?? project.spent), "USD", "en")} of spend?`}
                    body={`${project.title_en} will be published with this spend marked as verified by finance. The figure becomes visible on public pages and the action is recorded in the audit log.`}
                    confirmLabel="Verify spend"
                    disabled={pending === project.id}
                    onConfirm={() => verify(project)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
