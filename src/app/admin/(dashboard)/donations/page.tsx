import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/money";
import { listDonations, donationStats } from "@/modules/donations/service";

export const dynamic = "force-dynamic";

type Tone = "success" | "warning" | "danger" | "neutral" | "info" | "brand";
const statusTone = (status: string): Tone =>
  status === "SUCCEEDED" ? "success" : status === "PENDING" ? "warning" : status === "FAILED" ? "danger" : "neutral";

export default function AdminDonationsPage({ searchParams }: { searchParams: { status?: string } }) {
  const user = requireUser();
  if (!can(user, "donations.view")) return <Denied />;

  const all = listDonations(300);
  const status = searchParams.status;
  const donations = status && status !== "all" ? all.filter((d) => d.status === status) : all;
  const stats = donationStats();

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
          headers={["Reference", "Donor", "Amount", "Destination", "Donation", "Payment", "Created"]}
        >
          {donations.map((donation) => (
            <tr key={donation.id} className="hover:bg-[#faf9f6]">
              <td className="px-4 py-3 font-mono text-[11px] text-ink-muted">{donation.reference}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{donation.donor_name ?? "Anonymous"}</p>
                <p className="text-[11px] text-ink-muted">{donation.donor_email ?? "—"}</p>
              </td>
              <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(donation.amount, donation.currency, "en")}</td>
              <td className="px-4 py-3 text-ink-muted">{donation.project_title_en ?? donation.campaign_title_en ?? "General fund"}</td>
              <td className="px-4 py-3"><Pill tone={statusTone(donation.status)}>{donation.status}</Pill></td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{donation.payment_status ?? "—"}</td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(donation.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
