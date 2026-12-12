import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusFor, Denied } from "@/components/admin/shell";
import { formatDate, formatMoney, percent } from "@/lib/money";
import { listAllCampaigns } from "@/modules/campaigns/service";

export const dynamic = "force-dynamic";

/*
 * Appeals register.
 *
 * Deadline position is shown next to funding because an appeal that is short of
 * target and out of time needs a decision, while an appeal short of target with
 * months left does not.
 */
export default async function AdminCampaignsPage() {
  const user = await requireUser();
  if (!can(user, "campaigns.manage")) return <Denied />;
  const campaigns = await listAllCampaigns();
  const active = campaigns.filter((c) => c.status === "ACTIVE");

  return (
    <AdminShell
      user={user}
      current="/admin/campaigns"
      title="Campaigns"
      subtitle={`${active.length} active · ${campaigns.length - active.length} closed or draft`}
      actions={<Link href="/admin/campaigns/new" className="btn-primary btn-sm">New campaign</Link>}
    >
      <AdminCard>
        <DataTable
          isEmpty={campaigns.length === 0}
          empty="No appeals yet. A campaign is a public fundraising ask with a target and, optionally, a deadline."
          caption="Appeals with funding position and deadline"
          headers={["Campaign", "Linked project", "Status", "Raised", "Target", "Deadline", ""]}
        >
          {campaigns.map((campaign) => {
            const funded = percent(campaign.raised, campaign.target);
            const daysLeft = campaign.deadline
              ? Math.ceil((new Date(campaign.deadline).getTime() - Date.now()) / 86_400_000)
              : null;
            return (
              <tr key={campaign.id} className="hover:bg-[#FAFBFA]">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/campaigns/${campaign.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                    {campaign.title_en}
                  </Link>
                  <p className="text-[10.5px] text-ink-muted" dir="rtl">{campaign.title_ar}</p>
                </td>
                <td className="max-w-[12rem] truncate px-4 py-2.5 text-[11px] text-ink-muted">
                  {campaign.project_title_en ?? "General fund"}
                </td>
                <td className="px-4 py-2.5"><StatusFor status={campaign.status} /></td>
                <td className="px-4 py-2.5">
                  <p className="tabular font-medium text-ink">{formatMoney(campaign.raised, "USD", "en")}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-[3px] w-16 bg-[#E8EAE5]">
                      <div className="h-full bg-brand-600" style={{ width: `${funded}%` }} />
                    </div>
                    <span className="tabular text-[10px] text-ink-muted">{funded}%</span>
                  </div>
                </td>
                <td className="tabular px-4 py-2.5 text-ink-muted">{formatMoney(campaign.target, "USD", "en")}</td>
                <td className="px-4 py-2.5 text-[10.5px]">
                  {campaign.deadline ? (
                    <>
                      <p className="tabular text-ink-soft">{formatDate(campaign.deadline, "en")}</p>
                      <p className="text-ink-muted">
                        {daysLeft !== null && daysLeft >= 0 ? `${daysLeft} days left` : "closed"}
                      </p>
                    </>
                  ) : (
                    <span className="text-ink-muted">Open-ended</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-end">
                  <Link href={`/admin/campaigns/${campaign.id}`} className="text-[11px] font-medium text-brand-700 hover:underline">Open</Link>
                </td>
              </tr>
            );
          })}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
