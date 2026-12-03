import { db, cuid, nowIso } from "@/lib/db";

export interface VolunteerRow {
  id: string; name: string; email: string; phone: string;
  interests: string; skills: string | null; status: string; created_at: string;
}

export function createVolunteer(input: { name: string; email: string; phone: string; interests: string; skills?: string | null }) {
  const id = cuid("vol_");
  db.prepare(
    `INSERT INTO volunteers (id, name, email, phone, interests, skills, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
  ).run(id, input.name, input.email, input.phone, input.interests, input.skills ?? null, nowIso());
  return id;
}

export function listVolunteers(limit = 200): VolunteerRow[] {
  return db.prepare(`SELECT * FROM volunteers ORDER BY created_at DESC LIMIT ?`).all(limit) as VolunteerRow[];
}

export function updateVolunteerStatus(id: string, status: string) {
  return db.prepare(`UPDATE volunteers SET status = ? WHERE id = ?`).run(status, id).changes > 0;
}
