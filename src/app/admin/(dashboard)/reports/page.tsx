import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/money";
import { listAllReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const user = await requireUser();
  if (!can(user, "reports.manage")) return <Denied />;
  const reports = listAllReports();

  return (
    <AdminShell user={user} current="/admin/reports" title="Reports" subtitle={`${reports.filter((r) => r.published).length} public · ${reports.filter((r) => !r.published).length} internal`}>
      <AdminCard>
        <DataTable
          isEmpty={reports.length === 0}
          empty="No reports."
          headers={["Title", "Type", "Project", "Visibility", "Created"]}
        >
          {reports.map((report) => (
            <tr key={report.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{report.title_en}</p>
                <p className="text-[11px] text-ink-muted">{report.title_ar}</p>
              </td>
              <td className="px-4 py-3"><Pill tone="brand">{report.type}</Pill></td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{report.project_id ?? "—"}</td>
              <td className="px-4 py-3">
                <Pill tone={report.published ? "success" : "neutral"}>{report.published ? "Public" : "Internal"}</Pill>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(report.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
