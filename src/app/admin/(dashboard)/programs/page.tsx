import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listAllPrograms } from "@/modules/programs/service";

export const dynamic = "force-dynamic";

export default async function AdminProgramsPage() {
  const user = await requireUser();
  if (!can(user, "programs.manage")) return <Denied />;
  const programs = await listAllPrograms();
  const published = programs.filter((p) => p.published).length;

  return (
    <AdminShell
      user={user}
      current="/admin/programs"
      title="Programs"
      subtitle={`${programs.length} programmes · ${published} published · ${programs.length - published} not public`}
      actions={
        can(user, "programs.manage") ? (
          <Link href="/admin/programs/new" className="btn-primary btn-sm">New program</Link>
        ) : undefined
      }
    >
      <AdminCard>
        <DataTable
          isEmpty={programs.length === 0}
          empty="No programme records yet. A programme groups the projects that deliver it."
          caption="Programme records with sector, status and project coverage"
          headers={["Programme", "Sector", "Status", "Projects", "Visibility", "Created", ""]}
        >
          {programs.map((program) => (
            <tr key={program.id} className="hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5">
                <Link href={`/admin/programs/${program.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                  {program.title_en}
                </Link>
                <p className="text-[10.5px] text-ink-muted" dir="rtl">{program.title_ar}</p>
              </td>
              <td className="px-4 py-2.5 text-ink-muted">{program.sector_name_en ?? "—"}</td>
              <td className="px-4 py-2.5"><StatusFor status={program.status} /></td>
              <td className="tabular px-4 py-2.5 text-ink-soft">{program.project_count}</td>
              <td className="px-4 py-2.5">
                <StatusFor status={program.published ? "PUBLISHED" : "DRAFT"} />
              </td>
              <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(program.created_at, "en")}</td>
              <td className="px-4 py-2.5 text-end">
                <Link href={`/admin/programs/${program.id}`} className="text-[11px] font-medium text-brand-700 hover:underline">Open</Link>
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
