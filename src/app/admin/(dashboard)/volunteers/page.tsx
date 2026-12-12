import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listVolunteers } from "@/modules/volunteers/service";

export const dynamic = "force-dynamic";

export default async function AdminVolunteersPage() {
  const user = await requireUser();
  if (!can(user, "volunteers.manage")) return <Denied />;
  const volunteers = await listVolunteers();
  const pending = volunteers.filter((v) => v.status === "PENDING").length;

  return (
    <AdminShell
      user={user}
      current="/admin/volunteers"
      title="Volunteers"
      subtitle={`${volunteers.length} applications · ${pending} awaiting a decision`}
    >
      <AdminCard>
        <DataTable
          isEmpty={volunteers.length === 0}
          empty="No volunteer applications yet. Submissions from the Get involved page appear here."
          caption="Volunteer applications"
          dense
          headers={["Applicant", "Contact", "Interests", "Skills offered", "Status", "Applied"]}
        >
          {volunteers.map((v) => (
            <tr key={v.id} className="align-top hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5 font-medium text-ink">{v.name}</td>
              <td className="px-4 py-2.5 text-[10.5px] text-ink-muted">
                <a href={`mailto:${v.email}`} className="block text-brand-700 hover:underline" dir="ltr">{v.email}</a>
                <span dir="ltr">{v.phone}</span>
              </td>
              <td className="max-w-[16rem] px-4 py-2.5 text-[11px] text-ink-soft">{v.interests}</td>
              <td className="max-w-[16rem] px-4 py-2.5 text-[10.5px] text-ink-muted">{v.skills ?? "—"}</td>
              <td className="px-4 py-2.5"><StatusFor status={v.status} /></td>
              <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(v.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
