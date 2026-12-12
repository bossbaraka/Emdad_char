import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, Denied } from "@/components/admin/shell";
import { listAllProjects } from "@/modules/projects/service";
import { formatMoney, formatDateShort, percent } from "@/lib/money";

export const dynamic = "force-dynamic";

/*
 * Projects register.
 *
 * The operational question this table answers is "what needs attention?" —
 * so verification state and funding gap are columns, not hidden on detail
 * pages, and unpublished records are marked rather than filtered away.
 */
export default async function AdminProjectsPage() {
  const user = await requireUser();
  if (!can(user, "projects.update")) return <Denied />;
  const projects = await listAllProjects();

  const unpublished = projects.filter((p) => !p.published).length;
  const awaitingSpend = projects.filter((p) => p.spent > 0 && p.verified_spent !== 1).length;

  return (
    <AdminShell
      user={user}
      current="/admin/projects"
      title="Projects"
      subtitle={`${projects.length} records · ${projects.length - unpublished} published · ${awaitingSpend} awaiting spend verification`}
      actions={
        can(user, "projects.create") ? (
          <Link href="/admin/projects/new" className="btn-primary btn-sm">
            New project
          </Link>
        ) : undefined
      }
    >
      <AdminCard>
        <DataTable
          isEmpty={projects.length === 0}
          empty="No project records yet. Create one to begin."
          caption="All project records with funding and verification state"
          headers={["Project", "Sector", "Status", "Funding", "Spend", "Published", ""]}
        >
          {projects.map((project) => {
            const funded = percent(project.raised, project.budget);
            return (
              <tr key={project.id} className="hover:bg-[#FAFBFA]">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/projects/${project.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                    {project.title_en}
                  </Link>
                  <p className="text-[10.5px] text-ink-muted" dir="rtl">{project.title_ar}</p>
                </td>
                <td className="px-4 py-2.5 text-ink-muted">{project.sector_name_en ?? "—"}</td>
                <td className="px-4 py-2.5">
                  <StatusChip
                    status={project.status === "ACTIVE" ? "ok" : project.status === "PLANNED" ? "info" : "neutral"}
                    label={project.status}
                  />
                </td>
                <td className="px-4 py-2.5">
                  <p className="tabular font-medium text-ink">{formatMoney(project.raised, "USD", "en")}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-[3px] w-16 bg-[#E8EAE5]">
                      <div className="h-full bg-brand-600" style={{ width: `${funded}%` }} />
                    </div>
                    <span className="tabular text-[10px] text-ink-muted">{funded}% of {formatMoney(project.budget, "USD", "en")}</span>
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  {project.verified_spent ? (
                    <StatusChip status="ok" label={formatMoney(project.spent, "USD", "en")} />
                  ) : project.spent > 0 ? (
                    <StatusChip status="pending" label="Unverified" />
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <StatusChip status={project.published ? "ok" : "neutral"} label={project.published ? "Published" : "Draft"} />
                </td>
                <td className="px-4 py-2.5 text-end">
                  <Link href={`/admin/projects/${project.id}`} className="text-[11px] font-medium text-brand-700 hover:underline">
                    Open
                  </Link>
                </td>
              </tr>
            );
          })}
        </DataTable>
      </AdminCard>

      <p className="mt-3 text-[10.5px] leading-relaxed text-ink-muted">
        Spend is verified by the finance role only, and every verification is written to the audit log. A project
        with edited spend reverts to unverified until the new figure is approved.
      </p>
    </AdminShell>
  );
}
