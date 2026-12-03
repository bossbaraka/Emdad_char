import { db, cuid, nowIso } from "@/lib/db";

export interface InquiryRow {
  id: string; type: string; name: string; email: string;
  subject: string; message: string; status: string; created_at: string;
}

export function createInquiry(input: Omit<InquiryRow, "id" | "status" | "created_at">) {
  const id = cuid("inq_");
  db.prepare(
    `INSERT INTO inquiries (id, type, name, email, subject, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'NEW', ?)`,
  ).run(id, input.type, input.name, input.email, input.subject, input.message, nowIso());
  return id;
}

export function listInquiries(limit = 100): InquiryRow[] {
  return db.prepare(`SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?`).all(limit) as InquiryRow[];
}

export function updateInquiryStatus(id: string, status: string) {
  return db.prepare(`UPDATE inquiries SET status = ? WHERE id = ?`).run(status, id).changes > 0;
}
