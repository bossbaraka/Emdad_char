import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate, formatNumber } from "@/lib/money";
import { listBeneficiaries, aggregateBeneficiaryStats } from "@/modules/beneficiaries/service";
import { recordAudit } from "@/modules/audit/service";

export const dynamic = "force-dynamic";

/*
 * Restricted register of identifiable people.
 *
 * The warning is structural rather than decorative: access is itself an
 * auditable event, notes are hidden without beneficiaries.update, and national
 * identifiers are shown but never searchable from this screen.
 */
export default async function AdminBeneficiariesPage() {
  const user = await requireUser();
  if (!can(user, "beneficiaries.view")) return <Denied />;

  recordAudit({ userId: user.id, userEmail: user.email, action: "beneficiaries.viewed", entity: "beneficiary" });

  const rows = await listBeneficiaries(200);
  const stats = await aggregateBeneficiaryStats();

  return (
    <AdminShell
      user={user}
      current="/admin/beneficiaries"
      title="Beneficiaries"
      subtitle={`Restricted · ${formatNumber(stats.total, "en")} households · ${formatNumber(stats.people_reached, "en")} people`}
    >
      <div className="mb-2 border-s-2 border-rose-700 bg-rose-50 px-3 py-2.5">
        <p className="text-[11.5px] font-semibold text-rose-900">Sensitive personal data · بيانات شخصية حساسة</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-rose-800">
          This view is written to the audit trail under your account. Do not export, screenshot or forward these
          records outside authorised humanitarian channels. Notes are hidden from roles without
          <span className="mx-1 font-mono">beneficiaries.update</span>.
        </p>
      </div>

      <AdminCard>
        <DataTable
          isEmpty={rows.length === 0}
          empty="No beneficiary records. Households are registered during field assessment."
          caption="Identifiable beneficiary records"
          dense
          headers={["Head of household", "National ID", "Phone", "Size", "Project", "Status", "Internal notes", "Registered"]}
        >
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5 font-medium text-ink">{row.full_name}</td>
              <td className="px-4 py-2.5 font-mono text-[10.5px] text-ink-muted">{row.national_id}</td>
              <td className="px-4 py-2.5 text-[10.5px] text-ink-muted" dir="ltr">{row.phone}</td>
              <td className="tabular px-4 py-2.5 text-ink-soft">{row.family_size}</td>
              <td className="max-w-[12rem] truncate px-4 py-2.5 text-[10.5px] text-ink-muted">{row.project_title_en ?? "—"}</td>
              <td className="px-4 py-2.5"><StatusFor status={row.status} /></td>
              <td className="max-w-[15rem] px-4 py-2.5 text-[10.5px] leading-relaxed text-ink-muted">
                {can(user, "beneficiaries.update") ? row.notes ?? "—" : "•••• restricted"}
              </td>
              <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(row.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
