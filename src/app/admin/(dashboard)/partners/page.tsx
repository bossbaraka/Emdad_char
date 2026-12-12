import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, Denied } from "@/components/admin/shell";
import { listPartners } from "@/modules/organization/service";

export const dynamic = "force-dynamic";

/*
 * Partners register.
 *
 * A partnership is a claim about another organisation, so the register keeps the
 * evidence visible: category, a description written by us, and whether a public
 * source exists. Nothing is presented on the public site without a description.
 */
export default async function AdminPartnersPage() {
  const user = await requireUser();
  if (!can(user, "partners.manage")) return <Denied />;
  const partners = await listPartners();
  const undocumented = partners.filter((p) => !p.website).length;

  return (
    <AdminShell
      user={user}
      current="/admin/partners"
      title="Partners"
      subtitle={`${partners.length} listed · ${undocumented} without a public source`}
    >
      <AdminCard>
        <DataTable
          isEmpty={partners.length === 0}
          empty="No partners listed. Only add an organisation once a cooperation agreement is documented."
          caption="Partner organisations with category and public source"
          headers={["Organisation", "Category", "Cooperation", "Public source"]}
        >
          {partners.map((partner) => (
            <tr key={partner.id} className="align-top hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5">
                <p className="font-medium text-ink">{partner.name_en}</p>
                <p className="text-[10.5px] text-ink-muted" dir="rtl">{partner.name_ar}</p>
              </td>
              <td className="px-4 py-2.5">
                <StatusChip status="info" label={partner.category.replace(/_/g, " ")} />
              </td>
              <td className="max-w-[26rem] px-4 py-2.5 text-[11px] leading-relaxed text-ink-muted">{partner.desc_en || "—"}</td>
              <td className="px-4 py-2.5 text-[11px]">
                {partner.website ? (
                  <a href={partner.website} className="text-brand-700 hover:underline" target="_blank" rel="noopener noreferrer">
                    {new URL(partner.website).hostname}
                  </a>
                ) : (
                  <StatusChip status="pending" label="None recorded" />
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
