import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/money";
import { listVolunteers } from "@/modules/volunteers/service";

export const dynamic = "force-dynamic";

export default async function AdminVolunteersPage() {
  const user = await requireUser();
  if (!can(user, "volunteers.manage")) return <Denied />;
  const volunteers = listVolunteers();

  return (
    <AdminShell user={user} current="/admin/volunteers" title="Volunteers" subtitle={`${volunteers.filter((v) => v.status === "PENDING").length} pending applications`}>
      <AdminCard>
        <DataTable
          isEmpty={volunteers.length === 0}
          empty="No volunteer applications."
          headers={["Name", "Email", "Phone", "Interests", "Skills", "Status", "Applied"]}
        >
          {volunteers.map((v) => (
            <tr key={v.id} className="hover:bg-linen">
              <td className="px-4 py-3 font-medium text-ink">{v.name}</td>
              <td className="px-4 py-3 text-ink-muted" dir="ltr">{v.email}</td>
              <td className="px-4 py-3 text-ink-muted" dir="ltr">{v.phone}</td>
              <td className="px-4 py-3 text-ink-soft">{v.interests}</td>
              <td className="max-w-[220px] px-4 py-3 text-[11px] text-ink-muted">{v.skills ?? "—"}</td>
              <td className="px-4 py-3">
                <Pill tone={v.status === "APPROVED" ? "success" : v.status === "PENDING" ? "warning" : "neutral"}>{v.status}</Pill>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(v.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
