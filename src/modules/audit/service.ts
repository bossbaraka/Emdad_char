import { db, cuid, nowIso } from "@/lib/db";

export function recordAudit(input: {
  userId?: string | null;
  userEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: unknown;
  ip?: string | null;
}) {
  db.prepare(
    `INSERT INTO audit_logs (id, user_id, user_email, action, entity, entity_id, details, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    cuid("aud_"),
    input.userId ?? null,
    input.userEmail ?? null,
    input.action,
    input.entity,
    input.entityId ?? null,
    input.details === undefined ? null : JSON.stringify(input.details),
    input.ip ?? null,
    nowIso(),
  );
}

export function listAudit(limit = 50) {
  return db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`).all(limit) as Array<{
    id: string; user_email: string | null; action: string; entity: string;
    entity_id: string | null; details: string | null; created_at: string;
  }>;
}
