import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { listPartners } from "@/modules/organization/service";

export const dynamic = "force-dynamic";

export default async function AdminPartnersPage() {
  const user = await requireUser();
  if (!can(user, "partners.manage")) return <Denied />;
  const partners = listPartners();

  return (
    <AdminShell user={user} current="/admin/partners" title="Partners" subtitle={`${partners.length} institutional partnerships`}>
      <AdminCard>
        <DataTable
          isEmpty={partners.length === 0}
          empty="No partners."
          headers={["Name", "Category", "Description", "Website"]}
        >
          {partners.map((partner) => (
            <tr key={partner.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{partner.name_en}</p>
                <p className="text-[11px] text-ink-muted" dir="rtl">{partner.name_ar}</p>
              </td>
              <td className="px-4 py-3"><Pill tone="neutral">{partner.category.replace(/_/g, " ")}</Pill></td>
              <td className="max-w-[380px] px-4 py-3 text-[11px] leading-relaxed text-ink-muted">{partner.desc_en}</td>
              <td className="px-4 py-3 text-[11px] text-brand-700">
                {partner.website ? <a href={partner.website} className="hover:underline" target="_blank" rel="noopener noreferrer">Link</a> : "—"}
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
