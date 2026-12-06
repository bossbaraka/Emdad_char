import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { StatusPill } from "@/components/cards";
import { formatDate, formatMoney, percent } from "@/lib/money";
import { listAllCampaigns } from "@/modules/campaigns/service";

export const dynamic = "force-dynamic";

export default async function AdminCampaignsPage() {
  const user = await requireUser();
  if (!can(user, "campaigns.manage")) return <Denied />;
  const campaigns = listAllCampaigns();

  return (
    <AdminShell
      user={user}
      current="/admin/campaigns"
      title="Campaigns"
      subtitle={`${campaigns.filter((c) => c.status === "ACTIVE").length} active`}
      actions={<a href="/admin/campaigns/new" className="btn-primary btn-sm">+ New campaign</a>}
    >
      <AdminCard>
        <DataTable
          isEmpty={campaigns.length === 0}
          empty="No campaigns."
          headers={["Title", "Linked project", "Status", "Raised", "Target", "%", "Deadline", ""]}
        >
          {campaigns.map((campaign) => (
            <tr key={campaign.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <a href={`/admin/campaigns/${campaign.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">{campaign.title_en}</a>
                <p className="text-[11px] text-ink-muted">{campaign.title_ar}</p>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{campaign.project_title_en ?? "General fund"}</td>
              <td className="px-4 py-3"><StatusPill status={campaign.status} locale="en" /></td>
              <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(campaign.raised, "USD", "en")}</td>
              <td className="px-4 py-3 tabular-nums text-ink-muted">{formatMoney(campaign.target, "USD", "en")}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-14 overflow-hidden rounded-full bg-brand-50">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent(campaign.raised, campaign.target)}%` }} />
                  </div>
                  <span className="text-[11px] tabular-nums text-ink-muted">{percent(campaign.raised, campaign.target)}%</span>
                </div>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">
                {campaign.deadline ? formatDate(campaign.deadline, "en") : "—"}
              </td>
              <td className="px-4 py-3 text-end">
                <a href={`/admin/campaigns/${campaign.id}`} className="text-[11px] font-semibold text-brand-700 hover:underline">Edit</a>
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
