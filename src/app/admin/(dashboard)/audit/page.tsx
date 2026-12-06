import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusChip, Denied } from "@/components/admin/shell";
import { listAudit } from "@/modules/audit/service";
import { listRecentWebhookEvents } from "@/modules/payments/webhook";

export const dynamic = "force-dynamic";

/*
 * Audit trail.
 *
 * Append-only, newest first, with the actor and the affected record on the same
 * line so an investigation can be read top-down. Webhook events sit alongside it
 * because payment-state changes are the other half of the same story.
 */
export default async function AdminAuditPage() {
  const user = await requireUser();
  if (!can(user, "audit.view")) return <Denied />;
  const entries = listAudit(200);
  const webhooks = listRecentWebhookEvents(10);
  const unprocessed = webhooks.filter((event) => !event.processed).length;

  return (
    <AdminShell
      user={user}
      current="/admin/audit"
      title="Audit log"
      subtitle={`${entries.length} entries · append-only · ${unprocessed} unprocessed payment event${unprocessed === 1 ? "" : "s"}`}
    >
      <AdminCard title="Activity" description="Critical operations, newest first">
        <DataTable
          isEmpty={entries.length === 0}
          empty="No audit entries recorded yet."
          caption="Audit log entries"
          dense
          headers={["When", "Actor", "Action", "Entity", "Record", "Details"]}
        >
          {entries.map((entry) => (
            <tr key={entry.id} className="align-top hover:bg-[#FAFBFA]">
              <td className="whitespace-nowrap px-4 py-2 font-mono text-[10px] text-ink-muted">
                {new Date(entry.created_at).toLocaleString("en-GB", { hour12: false })}
              </td>
              <td className="px-4 py-2 text-[10.5px] text-ink-soft">{entry.user_email ?? "system"}</td>
              <td className="whitespace-nowrap px-4 py-2 font-mono text-[10.5px] text-brand-800">{entry.action}</td>
              <td className="px-4 py-2 text-[10.5px] text-ink-muted">{entry.entity}</td>
              <td className="px-4 py-2 font-mono text-[10px] text-ink-muted">{entry.entity_id ?? "—"}</td>
              <td className="max-w-[26rem] truncate px-4 py-2 font-mono text-[10px] text-ink-muted" title={entry.details ?? undefined}>
                {entry.details ?? "—"}
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>

      <div className="mt-2">
        <AdminCard title="Payment provider events" description="Each event is processed exactly once — unique constraint on the provider event ID">
          <ul className="divide-y divide-[#E8EAE5]">
            {webhooks.map((event) => (
              <li key={event.stripe_event_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="truncate font-mono text-[10.5px] text-ink-soft">{event.type}</span>
                <StatusChip status={event.processed ? "ok" : "pending"} label={event.processed ? "processed" : "pending"} />
              </li>
            ))}
            {webhooks.length === 0 && (
              <li className="px-4 py-10 text-center text-[12px] text-ink-muted">No payment events received.</li>
            )}
          </ul>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
