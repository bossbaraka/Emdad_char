import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, Metric, StatusChip } from "@/components/admin/shell";
import { listAllProjects } from "@/modules/projects/service";
import { listAllPrograms } from "@/modules/programs/service";
import { listAllCampaigns } from "@/modules/campaigns/service";
import { donationStats, listDonations } from "@/modules/donations/service";
import { aggregateBeneficiaryStats } from "@/modules/beneficiaries/service";
import { listPendingArticles } from "@/modules/content/service";
import { listAudit } from "@/modules/audit/service";
import { listInquiries } from "@/modules/inquiries/service";
import { formatDateShort, formatMoney, formatNumber, percent } from "@/lib/money";

export const dynamic = "force-dynamic";

/*
 * Overview.
 *
 * A duty console rather than a dashboard of gauges: the figures a coordinator
 * checks at the start of a shift, then the queues that need a decision, then the
 * audit trail. Each figure states what it is computed from so nobody has to
 * guess whether "total raised" means confirmed or pledged.
 */
export default async function AdminOverviewPage() {
  const user = await requireUser();

  const projects = await listAllProjects();
  const programs = await listAllPrograms();
  const campaigns = await listAllCampaigns();
  const stats = donationStats();
  const beneficiaries = await aggregateBeneficiaryStats();
  const pending = await listPendingArticles();
  const audits = listAudit(8);
  const inquiries = await listInquiries(5);

  const activeProjects = projects.filter((p) => p.status === "ACTIVE");
  const spendAwaiting = projects.filter((p) => p.spent > 0 && p.verified_spent !== 1);
  const activeCampaigns = campaigns.filter((c) => c.status === "ACTIVE");

  return (
    <AdminShell
      user={user}
      current="/admin"
      title="Overview"
      subtitle={`${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })} · ${user.name}`}
    >
      {/* Primary figures */}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Confirmed income"
          value={formatMoney(stats.succeeded, "USD", "en")}
          basis={`${stats.count_succeeded} donations · pending ${formatMoney(stats.pending, "USD", "en")}`}
          href={can(user, "donations.view") ? "/admin/donations" : undefined}
        />
        <Metric
          label="Active projects"
          value={formatNumber(activeProjects.length, "en")}
          basis={`of ${projects.length} project records`}
          href="/admin/projects"
        />
        <Metric
          label="Spend awaiting verification"
          value={formatNumber(spendAwaiting.length, "en")}
          basis={spendAwaiting.length ? "finance approval required" : "nothing outstanding"}
          href="/admin/donations"
          tone={spendAwaiting.length ? "alert" : "default"}
        />
        <Metric
          label="Beneficiaries registered"
          value={formatNumber(beneficiaries.total, "en")}
          basis={`${formatNumber(beneficiaries.people_reached, "en")} people in assessed or assisted households`}
          href={can(user, "beneficiaries.view") ? "/admin/beneficiaries" : undefined}
        />
      </div>

      {/* Decision queues */}
      <div className="mt-2 grid gap-2 lg:grid-cols-3">
        {can(user, "content.update") && (
          <AdminCard title="Content awaiting approval" action={<Link href="/admin/content" className="text-[11px] font-medium text-brand-700 hover:underline">Review</Link>}>
            <ul className="divide-y divide-[#E8EAE5]">
              {pending.slice(0, 4).map((article) => (
                <li key={article.id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-ink">{article.title_en}</p>
                    <p className="text-[10.5px] text-ink-muted">{article.category} · {formatDateShort(article.updated_at, "en")}</p>
                  </div>
                  <StatusChip status="pending" label="Pending" />
                </li>
              ))}
              {pending.length === 0 && (
                <li className="px-4 py-8 text-center text-[12px] text-ink-muted">Nothing awaiting approval.</li>
              )}
            </ul>
          </AdminCard>
        )}

        {can(user, "inquiries.manage") && (
          <AdminCard title="New inquiries" action={<Link href="/admin/inquiries" className="text-[11px] font-medium text-brand-700 hover:underline">Open</Link>}>
            <ul className="divide-y divide-[#E8EAE5]">
              {inquiries.map((inquiry) => (
                <li key={inquiry.id} className="px-4 py-2.5">
                  <p className="truncate text-[12px] font-medium text-ink">{inquiry.subject}</p>
                  <p className="truncate text-[10.5px] text-ink-muted">{inquiry.type} · {inquiry.email}</p>
                </li>
              ))}
              {inquiries.length === 0 && (
                <li className="px-4 py-8 text-center text-[12px] text-ink-muted">No inquiries received.</li>
              )}
            </ul>
          </AdminCard>
        )}

        {can(user, "campaigns.manage") && (
          <AdminCard title="Appeal performance" action={<Link href="/admin/campaigns" className="text-[11px] font-medium text-brand-700 hover:underline">Manage</Link>}>
            <ul className="divide-y divide-[#E8EAE5]">
              {activeCampaigns.slice(0, 4).map((campaign) => {
                const funded = percent(campaign.raised, campaign.target);
                return (
                  <li key={campaign.id} className="px-4 py-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[12px] font-medium text-ink">{campaign.title_en}</p>
                      <span className="tabular shrink-0 text-[10.5px] text-ink-muted">{funded}%</span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full bg-[#E8EAE5]">
                      <div className="h-full bg-brand-600" style={{ width: `${funded}%` }} />
                    </div>
                    <p className="tabular mt-1 text-[10px] text-ink-muted">
                      {formatMoney(campaign.raised, "USD", "en")} / {formatMoney(campaign.target, "USD", "en")}
                    </p>
                  </li>
                );
              })}
              {activeCampaigns.length === 0 && (
                <li className="px-4 py-8 text-center text-[12px] text-ink-muted">No open appeals.</li>
              )}
            </ul>
          </AdminCard>
        )}
      </div>

      {/* Records */}
      <div className="mt-2 grid gap-2 xl:grid-cols-[1.4fr_1fr]">
        {can(user, "donations.view") && (
          <AdminCard title="Recent donations" action={<Link href="/admin/donations" className="text-[11px] font-medium text-brand-700 hover:underline">All donations</Link>}>
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8F9F7]">
                  {["Reference", "Donor", "Destination", "Amount", "State"].map((h) => (
                    <th key={h} scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAE5]">
                {listDonations(6).map((donation) => (
                  <tr key={donation.id}>
                    <td className="px-4 py-2 font-mono text-[10.5px] text-ink-muted">{donation.reference}</td>
                    <td className="px-4 py-2 text-ink">{donation.donor_name ?? "Anonymous"}</td>
                    <td className="max-w-[12rem] truncate px-4 py-2 text-ink-muted">
                      {donation.project_title_en ?? donation.campaign_title_en ?? "General fund"}
                    </td>
                    <td className="tabular px-4 py-2 font-medium">{formatMoney(donation.amount, donation.currency, "en")}</td>
                    <td className="px-4 py-2">
                      <StatusChip
                        status={donation.status === "SUCCEEDED" ? "ok" : donation.status === "PENDING" ? "pending" : "failed"}
                        label={donation.status}
                      />
                    </td>
                  </tr>
                ))}
                {listDonations(6).length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-muted">No donations recorded.</td></tr>
                )}
              </tbody>
            </table>
          </AdminCard>
        )}

        {can(user, "audit.view") && (
          <AdminCard title="Regression trail" action={<Link href="/admin/audit" className="text-[11px] font-medium text-brand-700 hover:underline">Audit log</Link>}>
            <ul className="divide-y divide-[#E8EAE5]">
              {audits.map((entry) => (
                <li key={entry.id} className="px-4 py-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-mono text-[11px] text-brand-700">{entry.action}</p>
                    <time className="tabular shrink-0 text-[10px] text-ink-muted">
                      {formatDateShort(entry.created_at, "en")}
                    </time>
                  </div>
                  <p className="truncate text-[10.5px] text-ink-muted">
                    {entry.user_email ?? "system"} · {entry.entity}
                  </p>
                </li>
              ))}
              {audits.length === 0 && (
                <li className="px-4 py-8 text-center text-[12px] text-ink-muted">No audit entries yet.</li>
              )}
            </ul>
          </AdminCard>
        )}
      </div>

      {/* Programme coverage */}
      {can(user, "programs.manage") && (
        <div className="mt-2">
          <AdminCard title="Programme coverage" description="Published projects per programme, with confirmed income">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8F9F7]">
                  {["Programme", "Status", "Projects", "Income"].map((h) => (
                    <th key={h} scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAE5]">
                {programs.map((program) => {
                  const linked = projects.filter((p) => p.program_id === program.id);
                  const raised = linked.reduce((sum, p) => sum + p.raised, 0);
                  return (
                    <tr key={program.id}>
                      <td className="px-4 py-2">
                        <Link href="/admin/programs" className="font-medium text-ink hover:text-brand-700 hover:underline">
                          {program.title_en}
                        </Link>
                      </td>
                      <td className="px-4 py-2">
                        <StatusChip status={program.status === "ACTIVE" ? "ok" : "neutral"} label={program.status} />
                      </td>
                      <td className="tabular px-4 py-2 text-ink-soft">{linked.length}</td>
                      <td className="tabular px-4 py-2 text-ink-soft">{formatMoney(raised, "USD", "en")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </AdminCard>
        </div>
      )}
    </AdminShell>
  );
}
