import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { listAudit } from "@/modules/audit/service";
import { listRecentWebhookEvents } from "@/modules/payments/webhook";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await requireUser();
  if (!can(user, "audit.view")) return <Denied />;
  const entries = listAudit(200);
  const webhooks = listRecentWebhookEvents(10);

  return (
    <AdminShell user={user} current="/admin/audit" title="Audit log" subtitle="Append-only record of critical operations">
      <AdminCard>
        <DataTable
          isEmpty={entries.length === 0}
          empty="No audit entries."
          headers={["When", "Actor", "Action", "Entity", "Entity ID", "Details"]}
        >
          {entries.map((entry) => (
            <tr key={entry.id} className="align-top hover:bg-linen">
              <td className="whitespace-nowrap px-4 py-3 text-[11px] text-ink-muted">
                {new Date(entry.created_at).toLocaleString("en-GB")}
              </td>
              <td className="px-4 py-3 text-[12px] text-ink-soft">{entry.user_email ?? "system"}</td>
              <td className="px-4 py-3"><span className="font-mono text-[11px] text-brand-800">{entry.action}</span></td>
              <td className="px-4 py-3 text-[12px] text-ink-muted">{entry.entity}</td>
              <td className="px-4 py-3 font-mono text-[10px] text-ink-muted">{entry.entity_id ?? "—"}</td>
              <td className="max-w-[320px] truncate px-4 py-3 font-mono text-[10px] text-ink-muted">{entry.details ?? "—"}</td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>

      <div className="mt-5">
        <AdminCard>
          <div className="border-b border-line px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">Payment webhook events</h3>
            <p className="text-[11px] text-ink-muted">Each provider event is processed exactly once (unique constraint on event ID).</p>
          </div>
          <ul className="divide-y divide-line">
            {webhooks.map((event) => (
              <li key={event.stripe_event_id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="font-mono text-[11px] text-ink-soft">{event.type}</span>
                <span className={`pill ${event.processed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {event.processed ? "processed" : "pending"}
                </span>
              </li>
            ))}
            {webhooks.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink-muted">No webhook events received.</li>}
          </ul>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
