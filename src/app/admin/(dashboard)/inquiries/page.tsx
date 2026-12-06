import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/money";
import { listInquiries } from "@/modules/inquiries/service";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const user = await requireUser();
  if (!can(user, "inquiries.manage")) return <Denied />;
  const inquiries = listInquiries();

  return (
    <AdminShell user={user} current="/admin/inquiries" title="Inquiries" subtitle={`${inquiries.filter((i) => i.status === "NEW").length} new`}>
      <AdminCard>
        <DataTable
          isEmpty={inquiries.length === 0}
          empty="No inquiries received."
          headers={["Type", "From", "Subject", "Message", "Status", "Received"]}
        >
          {inquiries.map((inquiry) => (
            <tr key={inquiry.id} className="align-top hover:bg-linen">
              <td className="px-4 py-3"><Pill tone="brand">{inquiry.type}</Pill></td>
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{inquiry.name}</p>
                <p className="text-[11px] text-ink-muted" dir="ltr">{inquiry.email}</p>
              </td>
              <td className="px-4 py-3 text-ink-soft">{inquiry.subject}</td>
              <td className="max-w-[320px] px-4 py-3 text-[11px] leading-relaxed text-ink-muted">{inquiry.message}</td>
              <td className="px-4 py-3">
                <Pill tone={inquiry.status === "NEW" ? "warning" : inquiry.status === "RESOLVED" ? "success" : "neutral"}>
                  {inquiry.status}
                </Pill>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(inquiry.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
