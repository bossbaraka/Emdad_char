import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/money";
import { listBeneficiaries, aggregateBeneficiaryStats } from "@/modules/beneficiaries/service";
import { recordAudit } from "@/modules/audit/service";

export const dynamic = "force-dynamic";

export default async function AdminBeneficiariesPage() {
  const user = await requireUser();
  if (!can(user, "beneficiaries.view")) return <Denied />;

  // Access to identifiable beneficiary records is itself an auditable event.
  recordAudit({ userId: user.id, userEmail: user.email, action: "beneficiaries.viewed", entity: "beneficiary" });

  const rows = listBeneficiaries(200);
  const stats = aggregateBeneficiaryStats();

  return (
    <AdminShell user={user} current="/admin/beneficiaries" title="Beneficiaries" subtitle="Restricted — identifiable records">
      <div className="mb-5 flex items-start gap-3 rounded-xl2 border border-amber-200 bg-amber-50 px-4 py-3">
        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-200 text-[10px] font-bold text-amber-900">!</span>
        <p className="text-xs leading-relaxed text-amber-900">
          This section contains sensitive personal data. Access is written to the audit trail. Do not export or share
          outside authorized channels. Aggregate: {stats.total} records · {stats.people_reached} people reached.
        </p>
      </div>

      <AdminCard>
        <DataTable
          isEmpty={rows.length === 0}
          empty="No beneficiary records."
          headers={["Name", "National ID", "Phone", "Family size", "Project", "Status", "Internal notes", "Registered"]}
        >
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-linen">
              <td className="px-4 py-3 font-medium text-ink">{row.full_name}</td>
              <td className="px-4 py-3 font-mono text-[11px] text-ink-muted">{row.national_id}</td>
              <td className="px-4 py-3 text-ink-muted" dir="ltr">{row.phone}</td>
              <td className="px-4 py-3 tabular-nums">{row.family_size}</td>
              <td className="px-4 py-3 text-ink-muted">{row.project_title_en ?? "—"}</td>
              <td className="px-4 py-3"><Pill tone="neutral">{row.status}</Pill></td>
              <td className="max-w-[240px] px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
                {can(user, "beneficiaries.update") ? row.notes ?? "—" : "•••• restricted"}
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(row.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
