import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { StatusPill } from "@/components/cards";
import { listAllProjects } from "@/modules/projects/service";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const user = await requireUser();
  if (!can(user, "projects.update")) return <Denied />;
  const projects = listAllProjects();

  return (
    <AdminShell
      user={user}
      current="/admin/projects"
      title="Projects"
      subtitle={`${projects.length} projects · ${projects.filter((p) => p.published).length} published`}
      actions={
        can(user, "projects.create") ? (
          <Link href="/admin/projects/new" className="btn-primary btn-sm">+ New project</Link>
        ) : undefined
      }
    >
      <AdminCard>
        <DataTable
          isEmpty={projects.length === 0}
          empty="No projects yet."
          headers={["Title", "Sector", "Status", "Progress", "Raised", "Budget", "Published", ""]}
        >
          {projects.map((project) => (
            <tr key={project.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <Link href={`/admin/projects/${project.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                  {project.title_en}
                </Link>
                <p className="text-[11px] text-ink-muted">{project.title_ar}</p>
              </td>
              <td className="px-4 py-3 text-ink-muted">{project.sector_name_en ?? "—"}</td>
              <td className="px-4 py-3"><StatusPill status={project.status} locale="en" /></td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-brand-50">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${project.progress}%` }} />
                  </div>
                  <span className="text-[11px] tabular-nums text-ink-muted">{project.progress}%</span>
                </div>
              </td>
              <td className="px-4 py-3 tabular-nums">{formatMoney(project.raised, "USD", "en")}</td>
              <td className="px-4 py-3 tabular-nums text-ink-muted">{formatMoney(project.budget, "USD", "en")}</td>
              <td className="px-4 py-3">
                <span className={`pill ${project.published ? "bg-emerald-100 text-emerald-800" : "bg-line/70 text-ink-soft"}`}>
                  {project.published ? "Yes" : "No"}
                </span>
              </td>
              <td className="px-4 py-3 text-end">
                <Link href={`/admin/projects/${project.id}`} className="text-[11px] font-semibold text-brand-700 hover:underline">Edit</Link>
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
