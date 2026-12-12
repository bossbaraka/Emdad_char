import { cuid, nowIso } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";

export interface InquiryRow {
  id: string; type: string; name: string; email: string;
  subject: string; message: string; status: string; created_at: string;
}

export async function createInquiry(input: Omit<InquiryRow, "id" | "status" | "created_at">): Promise<string> {
  const id = cuid("inq_");
  await run(
    `INSERT INTO inquiries (id, type, name, email, subject, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'NEW', ?)`,
    [id, input.type, input.name, input.email, input.subject, input.message, nowIso()],
  );
  return id;
}

export async function listInquiries(limit = 100): Promise<InquiryRow[]> {
  return await many(`SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?`, [limit]) as unknown as InquiryRow[];
}

export async function updateInquiryStatus(id: string, status: string): Promise<boolean> {
  return (await run(`UPDATE inquiries SET status = ? WHERE id = ?`, [status, id])).changes > 0;
}
