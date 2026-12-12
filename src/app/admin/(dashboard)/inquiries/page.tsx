import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listInquiries } from "@/modules/inquiries/service";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const user = await requireUser();
  if (!can(user, "inquiries.manage")) return <Denied />;
  const inquiries = await listInquiries();
  const open = inquiries.filter((i) => i.status !== "RESOLVED" && i.status !== "CLOSED");

  return (
    <AdminShell
      user={user}
      current="/admin/inquiries"
      title="Inquiries"
      subtitle={`${open.length} open · ${inquiries.length - open.length} resolved`}
    >
      <AdminCard>
        <DataTable
          isEmpty={inquiries.length === 0}
          empty="No inquiries received. Messages from the contact and partnership forms appear here."
          caption="Inbound inquiries"
          dense
          headers={["Type", "From", "Subject and message", "Status", "Received"]}
        >
          {inquiries.map((inquiry) => (
            <tr key={inquiry.id} className="align-top hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5"><StatusChip status="info" label={inquiry.type} /></td>
              <td className="px-4 py-2.5">
                <p className="font-medium text-ink">{inquiry.name}</p>
                <a href={`mailto:${inquiry.email}`} className="text-[10.5px] text-brand-700 hover:underline" dir="ltr">
                  {inquiry.email}
                </a>
              </td>
              <td className="max-w-[32rem] px-4 py-2.5">
                <p className="text-[11.5px] font-medium text-ink-soft">{inquiry.subject}</p>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed text-ink-muted">{inquiry.message}</p>
              </td>
              <td className="px-4 py-2.5"><StatusFor status={inquiry.status} /></td>
              <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(inquiry.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
