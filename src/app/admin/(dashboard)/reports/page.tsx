import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listAllReports } from "@/modules/reports/service";

export const dynamic = "force-dynamic";

/*
 * Publications register.
 *
 * The audit question here is not "how many reports" but "what is published,
 * when was it filed, and does it have an attached document". A report with no
 * file is a placeholder, and the register says so rather than showing a blank
 * cell that looks like a rendering bug.
 */
export default async function AdminReportsPage() {
  const user = await requireUser();
  if (!can(user, "reports.manage")) return <Denied />;
  const reports = await listAllReports();
  const published = reports.filter((r) => r.published);

  return (
    <AdminShell
      user={user}
      current="/admin/reports"
      title="Reports"
      subtitle={`${published.length} published · ${reports.length - published.length} internal`}
    >
      <AdminCard>
        <DataTable
          isEmpty={reports.length === 0}
          empty="No reports filed yet. Published reports appear in the public archive."
          caption="Reports with publication state and attachment"
          headers={["Report", "Type", "Scope", "Publication", "File", "Filed"]}
        >
          {reports.map((report) => {
            const hasFile = Boolean(report.file_url);
            return (
              <tr key={report.id} className="hover:bg-[#FAFBFA]">
                <td className="px-4 py-2.5">
                  <p className="font-medium text-ink">{report.title_en}</p>
                  <p className="text-[10.5px] text-ink-muted" dir="rtl">{report.title_ar}</p>
                </td>
                <td className="px-4 py-2.5"><StatusChip status="info" label={report.type} /></td>
                <td className="max-w-[12rem] truncate px-4 py-2.5 text-[10.5px] text-ink-muted">
                  {report.project_id ? `Project ${report.project_id}` : "Organisation-wide"}
                </td>
                <td className="px-4 py-2.5"><StatusFor status={report.published ? "PUBLISHED" : "DRAFT"} /></td>
                <td className="px-4 py-2.5">
                  {hasFile ? (
                    <StatusChip status="ok" label="Attached" />
                  ) : (
                    <StatusChip status="pending" label="Missing" />
                  )}
                </td>
                <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(report.created_at, "en")}</td>
              </tr>
            );
          })}
        </DataTable>
      </AdminCard>

      <p className="mt-3 text-[10.5px] leading-relaxed text-ink-muted">
        A published report without an attached document is shown on the public archive as
        <span className="mx-1 font-medium text-ink-soft">Unavailable</span>
        rather than as a link that fails. Attach the file before announcing publication.
      </p>
    </AdminShell>
  );
}
