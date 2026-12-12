import { cuid, nowIso } from "@/lib/db";
import { many, run } from "@/lib/data-access";

export interface VolunteerRow {
  id: string; name: string; email: string; phone: string;
  interests: string; skills: string | null; status: string; created_at: string;
}

export async function createVolunteer(input: { name: string; email: string; phone: string; interests: string; skills?: string | null }): Promise<string> {
  const id = cuid("vol_");
  await run(
    `INSERT INTO volunteers (id, name, email, phone, interests, skills, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
    [id, input.name, input.email, input.phone, input.interests, input.skills ?? null, nowIso()],
  );
  return id;
}

export async function listVolunteers(limit = 200): Promise<VolunteerRow[]> {
  return await many(`SELECT * FROM volunteers ORDER BY created_at DESC LIMIT ?`, [limit]) as unknown as VolunteerRow[];
}

export async function updateVolunteerStatus(id: string, status: string): Promise<boolean> {
  return (await run(`UPDATE volunteers SET status = ? WHERE id = ?`, [status, id])).changes > 0;
}
