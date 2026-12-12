import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, Metric, Denied } from "@/components/admin/shell";
import { formatDate, formatMoney } from "@/lib/money";
import { listDonations, donationStats, type DonationWithMeta } from "@/modules/donations/service";
import { listAllProjects } from "@/modules/projects/service";
import { SpendVerification } from "@/components/admin/spend-verification";
import Link from "next/link";

export const dynamic = "force-dynamic";

/*
 * Donations ledger.
 *
 * Three states are deliberately kept apart because conflating them is how
 * charities misreport income: the donation record, the payment provider's
 * transaction state, and whether a receipt actually reached the donor. A
 * donation can be confirmed and still have an undelivered receipt, which is a
 * task, not a rounding error.
 */

const statusChip = (status: string) =>
  status === "SUCCEEDED" || status === "PARTIALLY_REFUNDED"
    ? ("ok" as const)
    : status === "PENDING"
      ? ("pending" as const)
      : status === "REFUNDED"
        ? ("info" as const)
        : ("failed" as const);

function ReceiptCell({ donation }: { donation: DonationWithMeta }) {
  if (donation.receipt_sent === 1) {
    return (
      <span className="text-ink-muted" title={donation.receipt_sent_at ?? undefined}>
        Sent {donation.receipt_sent_at ? formatDate(donation.receipt_sent_at, "en") : ""}
      </span>
    );
  }
  if (!donation.donor_email) return <span className="text-ink-muted">No address</span>;
  if (donation.status !== "SUCCEEDED" && donation.status !== "PARTIALLY_REFUNDED") {
    return <span className="text-ink-muted">—</span>;
  }
  if (donation.receipt_attempted_at) return <StatusChip status="failed" label="Failed — retry" />;
  return <StatusChip status="pending" label="Queued" />;
}

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "SUCCEEDED", label: "Confirmed" },
  { key: "PENDING", label: "Pending" },
  { key: "FAILED", label: "Failed" },
  { key: "REFUNDED", label: "Refunded" },
];

export default async function AdminDonationsPage({
  searchParams: pendingSearchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const searchParams = await pendingSearchParams;
  const user = await requireUser();
  if (!can(user, "donations.view")) return <Denied />;

  const all = listDonations(300);
  const status = searchParams.status;
  const activeFilter = status ?? "all";
  const donations = status && status !== "all" ? all.filter((d) => d.status === status) : all;
  const stats = donationStats();

  const allProjects = can(user, "projects.verify_spend") ? await listAllProjects() : [];
  const spendProjects = allProjects.map((project) => ({
        id: project.id,
        title_en: project.title_en,
        title_ar: project.title_ar,
        spent: project.spent,
        verified_spent: project.verified_spent,
      }));

  const unverifiedSpend = spendProjects.filter((p) => p.spent > 0 && p.verified_spent !== 1).length;
  const receiptFailures = all.filter(
    (d) => d.receipt_sent !== 1 && d.donor_email && d.receipt_attempted_at && d.status === "SUCCEEDED",
  ).length;
  const generalFund = all
    .filter((d) => d.status === "SUCCEEDED" && !d.project_title_en && !d.campaign_title_en)
    .reduce((sum, d) => sum + d.amount, 0);

  return (
    <AdminShell
      user={user}
      current="/admin/donations"
      title="Donations"
      subtitle="Confirmed income, provider state and receipt delivery — three separate facts"
    >
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Confirmed income"
          value={formatMoney(stats.succeeded, "USD", "en")}
          basis={`${stats.count_succeeded} donations · verified provider events only`}
        />
        <Metric
          label="Awaiting provider"
          value={formatMoney(stats.pending, "USD", "en")}
          basis={`${stats.count_pending} donations · excluded from public totals`}
        />
        <Metric
          label="Undesignated"
          value={formatMoney(generalFund, "USD", "en")}
          basis="allocated to the general fund"
        />
        <Metric
          label="Receipts to resolve"
          value={String(receiptFailures)}
          basis={receiptFailures ? "delivery failed after a confirmed payment" : "all confirmed receipts delivered"}
          tone={receiptFailures ? "alert" : "default"}
        />
      </div>

      {spendProjects.length > 0 && (
        <div className="mt-2">
          <SpendVerification projects={spendProjects} />
          {unverifiedSpend > 0 && (
            <p className="mt-2 border-s-2 border-ochre-600 bg-ochre-50 px-3 py-2 text-[11px] leading-relaxed text-ochre-700">
              {unverifiedSpend} project{unverifiedSpend === 1 ? "" : "s"} report spend that has not been approved by
              finance. Those figures are withheld from public pages until verified, and each approval is recorded in
              the audit log.
            </p>
          )}
        </div>
      )}

      <div className="mt-2 border border-[#DDE0DA] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE0DA] px-4 py-2">
          <nav aria-label="Filter by donation status" className="flex flex-wrap gap-1">
            {FILTERS.map((option) => {
              const active = activeFilter === option.key;
              const count =
                option.key === "all" ? all.length : all.filter((d) => d.status === option.key).length;
              return (
                <Link
                  key={option.key}
                  href={`/admin/donations${option.key === "all" ? "" : `?status=${option.key}`}`}
                  aria-current={active ? "true" : undefined}
                  className={
                    active
                      ? "inline-flex items-center gap-1.5 bg-brand-800 px-2.5 py-1 text-[11px] font-medium text-white"
                      : "inline-flex items-center gap-1.5 border border-[#DDE0DA] px-2.5 py-1 text-[11px] font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
                  }
                >
                  {option.label}
                  <span className={active ? "tabular text-white/70" : "tabular text-ink-muted"}>{count}</span>
                </Link>
              );
            })}
          </nav>
          <p className="tabular text-[10.5px] text-ink-muted">
            {donations.length} of {all.length} records
          </p>
        </div>

        <DataTable
          isEmpty={donations.length === 0}
          empty={
            all.length === 0
              ? "No donations recorded yet. Records appear here as soon as a donor starts a checkout."
              : `No donations with status ${activeFilter}. Clear the filter to see all ${all.length} records.`
          }
          caption="Donations with provider and receipt state"
          dense
          headers={["Reference", "Donor", "Amount", "Destination", "Donation", "Provider", "Receipt", "Created"]}
        >
          {donations.map((donation) => (
            <tr key={donation.id} className="hover:bg-[#FAFBFA]">
              <td className="whitespace-nowrap px-4 py-2 font-mono text-[10.5px] text-ink-muted">{donation.reference}</td>
              <td className="px-4 py-2">
                <p className="font-medium text-ink">{donation.donor_name ?? "Anonymous"}</p>
                <p className="text-[10.5px] text-ink-muted">{donation.donor_email ?? "—"}</p>
              </td>
              <td className="tabular whitespace-nowrap px-4 py-2 font-semibold">{formatMoney(donation.amount, donation.currency, "en")}</td>
              <td className="max-w-[13rem] truncate px-4 py-2 text-ink-muted">
                {donation.project_title_en ?? donation.campaign_title_en ?? "General fund"}
              </td>
              <td className="px-4 py-2"><StatusChip status={statusChip(donation.status)} label={donation.status} /></td>
              <td className="px-4 py-2 text-[10.5px] text-ink-muted">{donation.payment_status ?? "—"}</td>
              <td className="whitespace-nowrap px-4 py-2 text-[10.5px]"><ReceiptCell donation={donation} /></td>
              <td className="tabular whitespace-nowrap px-4 py-2 text-[10.5px] text-ink-muted">{formatDate(donation.created_at, "en")}</td>
            </tr>
          ))}
        </DataTable>
      </div>

      <p className="mt-3 text-[10.5px] leading-relaxed text-ink-muted">
        Totals follow the payment provider&apos;s verified events. A pending record is money that may never arrive, so
        it is never counted as income on the public site, and refunds reduce confirmed income rather than sitting in a
        separate ledger.
      </p>
    </AdminShell>
  );
}
