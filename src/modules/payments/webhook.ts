import { db, cuid, nowIso } from "@/lib/db";

/**
 * Webhook events are recorded before processing. The UNIQUE constraint on
 * stripe_event_id is what makes duplicate deliveries harmless — the provider
 * retries, and retries must never create duplicate financial records.
 */
export function claimWebhookEvent(stripeEventId: string, type: string, payload: string): { claimed: boolean } {
  const existing = db.prepare(`SELECT id, processed FROM webhook_events WHERE stripe_event_id = ?`).get(stripeEventId) as
    | { id: string; processed: number }
    | undefined;
  if (existing) return { claimed: existing.processed === 0 };
  db.prepare(
    `INSERT INTO webhook_events (id, stripe_event_id, type, processed, payload, created_at) VALUES (?, ?, ?, 0, ?, ?)`,
  ).run(cuid("whk_"), stripeEventId, type, payload.slice(0, 20000), nowIso());
  return { claimed: true };
}

export function markWebhookProcessed(stripeEventId: string) {
  db.prepare(`UPDATE webhook_events SET processed = 1 WHERE stripe_event_id = ?`).run(stripeEventId);
}

export function listRecentWebhookEvents(limit = 20) {
  return db
    .prepare(`SELECT stripe_event_id, type, processed, created_at FROM webhook_events ORDER BY created_at DESC LIMIT ?`)
    .all(limit) as Array<{ stripe_event_id: string; type: string; processed: number; created_at: string }>;
}
