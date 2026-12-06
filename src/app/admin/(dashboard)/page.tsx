import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard } from "@/components/admin/shell";
import { listAllProjects } from "@/modules/projects/service";
import { listAllPrograms } from "@/modules/programs/service";
import { listAllCampaigns } from "@/modules/campaigns/service";
import { donationStats, listDonations } from "@/modules/donations/service";
import { aggregateBeneficiaryStats } from "@/modules/beneficiaries/service";
import { listPendingArticles } from "@/modules/content/service";
import { listAudit } from "@/modules/audit/service";
import { listInquiries } from "@/modules/inquiries/service";
import { formatMoney, formatNumber, percent } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = await requireUser();

  const projects = listAllProjects();
  const programs = listAllPrograms();
  const campaigns = listAllCampaigns();
  const stats = donationStats();
  const beneficiaries = aggregateBeneficiaryStats();
  const pending = listPendingArticles();
  const audits = listAudit(6);
  const inquiries = listInquiries(5);

  const cards = [
    { label: "Active projects", value: formatNumber(projects.filter((p) => p.status === "ACTIVE").length, "en"), href: "/admin/projects", show: true },
    { label: "Active programs", value: formatNumber(programs.filter((p) => p.status === "ACTIVE").length, "en"), href: "/admin/programs", show: true },
    {
      label: "Total raised (confirmed)",
      value: formatMoney(stats.succeeded, "USD", "en"),
      href: can(user, "donations.view") ? "/admin/donations" : undefined,
      show: can(user, "donations.view"),
    },
    {
      label: "Pending approvals",
      value: formatNumber(pending.length, "en"),
      href: "/admin/content",
      show: can(user, "content.update"),
    },
    {
      label: "Beneficiaries registered",
      value: formatNumber(beneficiaries.total, "en"),
      href: "/admin/beneficiaries",
      show: can(user, "beneficiaries.view"),
    },
    {
      label: "Campaigns active",
      value: formatNumber(campaigns.filter((c) => c.status === "ACTIVE").length, "en"),
      href: "/admin/campaigns",
      show: can(user, "campaigns.manage"),
    },
  ].filter((c) => c.show);

  const recentDonations = can(user, "donations.view") ? listDonations(6) : [];

  return (
    <AdminShell user={user} current="/admin" title="Overview" subtitle={`Welcome back, ${user.name.split(" ")[0]}`}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href ?? "#"}
            className="rounded-xl2 border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{card.label}</p>
            <p className="mt-2 font-display text-2xl tracking-tight text-ink">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        {can(user, "donations.view") && (
          <AdminCard>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">Recent donations</h3>
              <Link href="/admin/donations" className="text-xs font-semibold text-brand-700 hover:underline">
                View all
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {recentDonations.map((donation) => (
                <li key={donation.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {donation.donor_name ?? "Anonymous donor"}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {donation.project_title_en ?? donation.campaign_title_en ?? "General fund"}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-[13px] font-semibold tabular-nums">{formatMoney(donation.amount, donation.currency, "en")}</p>
                    <p className="text-[10px] uppercase tracking-wide text-ink-muted">{donation.status}</p>
                  </div>
                </li>
              ))}
              {recentDonations.length === 0 && (
                <li className="px-5 py-10 text-center text-sm text-ink-muted">No donations yet.</li>
              )}
            </ul>
          </AdminCard>
        )}

        {can(user, "audit.view") && (
          <AdminCard>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">Recent activity</h3>
              <Link href="/admin/audit" className="text-xs font-semibold text-brand-700 hover:underline">
                Audit log
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {audits.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{entry.action}</p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {entry.user_email ?? "system"} · {entry.entity}
                    </p>
                  </div>
                  <time className="shrink-0 text-[11px] text-ink-muted">
                    {new Date(entry.created_at).toLocaleDateString("en-GB")}
                  </time>
                </li>
              ))}
            </ul>
          </AdminCard>
        )}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {can(user, "content.update") && (
          <AdminCard>
            <div className="border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">Pending content approvals</h3>
            </div>
            <ul className="divide-y divide-line">
              {pending.map((article) => (
                <li key={article.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <p className="truncate text-[13px] text-ink">{article.title_en}</p>
                  <Link href="/admin/content" className="text-[11px] font-semibold text-brand-700 hover:underline">
                    Review
                  </Link>
                </li>
              ))}
              {pending.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink-muted">Nothing awaiting approval.</li>}
            </ul>
          </AdminCard>
        )}

        {can(user, "inquiries.manage") && (
          <AdminCard>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">Inquiries</h3>
              <Link href="/admin/inquiries" className="text-xs font-semibold text-brand-700 hover:underline">
                Manage
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {inquiries.map((inquiry) => (
                <li key={inquiry.id} className="px-5 py-3">
                  <p className="truncate text-[13px] font-medium text-ink">{inquiry.subject}</p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {inquiry.type} · {inquiry.email}
                  </p>
                </li>
              ))}
            </ul>
          </AdminCard>
        )}
      </div>

      {can(user, "campaigns.manage") && (
        <div className="mt-5">
          <AdminCard>
            <div className="border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">Campaign performance</h3>
            </div>
            <ul className="divide-y divide-line">
              {campaigns.slice(0, 6).map((campaign) => (
                <li key={campaign.id} className="grid gap-2 px-5 py-3 sm:grid-cols-[1fr_180px_auto] sm:items-center">
                  <p className="truncate text-[13px] font-medium text-ink">{campaign.title_en}</p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-50">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent(campaign.raised, campaign.target)}%` }} />
                  </div>
                  <p className="text-[12px] tabular-nums text-ink-muted">
                    {formatMoney(campaign.raised, "USD", "en")} / {formatMoney(campaign.target, "USD", "en")}
                  </p>
                </li>
              ))}
            </ul>
          </AdminCard>
        </div>
      )}
    </AdminShell>
  );
}
