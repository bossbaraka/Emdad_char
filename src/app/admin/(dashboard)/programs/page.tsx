import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { StatusPill } from "@/components/cards";
import { formatDate } from "@/lib/money";
import { listAllPrograms } from "@/modules/programs/service";

export const dynamic = "force-dynamic";

export default async function AdminProgramsPage() {
  const user = await requireUser();
  if (!can(user, "programs.manage")) return <Denied />;
  const programs = listAllPrograms();

  return (
    <AdminShell
      user={user}
      current="/admin/programs"
      title="Programs"
      subtitle={`${programs.length} programs`}
      actions={<a href="/admin/programs/new" className="btn-primary btn-sm">+ New program</a>}
    >
      <AdminCard>
        <DataTable
          isEmpty={programs.length === 0}
          empty="No programs."
          headers={["Title", "Sector", "Status", "Projects", "Published", "Created", ""]}
        >
          {programs.map((program) => (
            <tr key={program.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <a href={`/admin/programs/${program.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">{program.title_en}</a>
                <p className="text-[11px] text-ink-muted">{program.title_ar}</p>
              </td>
              <td className="px-4 py-3 text-ink-muted">{program.sector_name_en ?? "—"}</td>
              <td className="px-4 py-3"><StatusPill status={program.status} locale="en" /></td>
              <td className="px-4 py-3 tabular-nums">{program.project_count}</td>
              <td className="px-4 py-3">
                <span className={`pill ${program.published ? "bg-emerald-100 text-emerald-800" : "bg-line/70 text-ink-soft"}`}>
                  {program.published ? "Yes" : "No"}
                </span>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(program.created_at, "en")}</td>
              <td className="px-4 py-3 text-end">
                <a href={`/admin/programs/${program.id}`} className="text-[11px] font-semibold text-brand-700 hover:underline">Edit</a>
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
