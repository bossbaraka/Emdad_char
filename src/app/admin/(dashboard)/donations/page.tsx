import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/money";
import { listDonations, donationStats, type DonationWithMeta } from "@/modules/donations/service";
import { listAllProjects } from "@/modules/projects/service";
import { SpendVerification } from "@/components/admin/spend-verification";

export const dynamic = "force-dynamic";

type Tone = "success" | "warning" | "danger" | "neutral" | "info" | "brand";
const statusTone = (status: string): Tone =>
  status === "SUCCEEDED" ? "success" : status === "PENDING" ? "warning" : status === "FAILED" ? "danger" : "neutral";

/** Receipt delivery is tracked separately from payment state, so show both. */
function ReceiptCell({ donation }: { donation: DonationWithMeta }) {
  if (donation.receipt_sent === 1) {
    return <span title={donation.receipt_sent_at ?? undefined}>{donation.receipt_sent_at ? formatDate(donation.receipt_sent_at, "en") : "Sent"}</span>;
  }
  if (!donation.donor_email) return <span className="text-ink-muted">No address</span>;
  if (donation.status !== "SUCCEEDED" && donation.status !== "PARTIALLY_REFUNDED") return <span>—</span>;
  if (donation.receipt_attempted_at) return <span className="font-medium text-rose-700">Failed — retry</span>;
  return <span className="text-amber-700">Queued</span>;
}

export default async function AdminDonationsPage({ searchParams: pendingSearchParams }: { searchParams: Promise<{ status?: string }> }) {
  const searchParams = await pendingSearchParams;
  const user = await requireUser();
  if (!can(user, "donations.view")) return <Denied />;

  const all = listDonations(300);
  const status = searchParams.status;
  const donations = status && status !== "all" ? all.filter((d) => d.status === status) : all;
  const stats = donationStats();
  const spendProjects = can(user, "projects.verify_spend")
    ? listAllProjects().map((project) => ({
        id: project.id,
        title_en: project.title_en,
        title_ar: project.title_ar,
        spent: project.spent,
        verified_spent: project.verified_spent,
      }))
    : [];

  return (
    <AdminShell user={user} current="/admin/donations" title="Donations" subtitle="Donor contributions — distinct from payment transactions">
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Confirmed</p>
          <p className="mt-1.5 font-display text-xl">{formatMoney(stats.succeeded, "USD", "en")}</p>
          <p className="text-[11px] text-ink-muted">{stats.count_succeeded} donations</p>
        </div>
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Pending</p>
          <p className="mt-1.5 font-display text-xl">{formatMoney(stats.pending, "USD", "en")}</p>
          <p className="text-[11px] text-ink-muted">{stats.count_pending} awaiting provider</p>
        </div>
        <div className="rounded-xl2 border border-line bg-white p-5 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Reconciliation</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">Confirmed totals derive from verified provider events only.</p>
        </div>
      </div>

      {spendProjects.length > 0 && <SpendVerification projects={spendProjects} />}

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["all", "SUCCEEDED", "PENDING", "FAILED", "REFUNDED"].map((option) => (
          <a
            key={option}
            href={`/admin/donations${option === "all" ? "" : `?status=${option}`}`}
            className={`pill ${(!status && option === "all") || status === option ? "bg-brand-600 text-white" : "bg-white text-ink-soft ring-1 ring-line"}`}
          >
            {option}
          </a>
        ))}
      </div>

      <AdminCard>
        <DataTable
          isEmpty={donations.length === 0}
          empty="No donations recorded yet."
          headers={["Reference", "Donor", "Amount", "Destination", "Donation", "Payment", "Receipt", "Created"]}
        >
          {donations.map((donation) => (
            <tr key={donation.id} className="hover:bg-linen">
              <td className="px-4 py-3 font-mono text-[11px] text-ink-muted">{donation.reference}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{donation.donor_name ?? "Anonymous"}</p>
                <p className="text-[11px] text-ink-muted">{donation.donor_email ?? "—"}</p>
              </td>
              <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(donation.amount, donation.currency, "en")}</td>
              <td className="px-4 py-3 text-ink-muted">{donation.project_title_en ?? donation.campaign_title_en ?? "General fund"}</td>
              <td className="px-4 py-3"><Pill tone={statusTone(donation.status)}>{donation.status}</Pill></td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{donation.payment_status ?? "—"}</td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">
                <ReceiptCell donation={donation} />
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(donation.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
