import { db, cuid, nowIso } from "@/lib/db";
import type { BeneficiaryRow } from "@/lib/types";

export interface BeneficiaryWithProject extends BeneficiaryRow {
  project_title_en: string | null;
  project_title_ar: string | null;
}

const base = `
  SELECT b.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar
  FROM beneficiaries b LEFT JOIN projects p ON p.id = b.project_id
`;

/** Restricted internal read model — only call behind beneficiaries.view. */
export function listBeneficiaries(limit = 200): BeneficiaryWithProject[] {
  return db.prepare(`${base} ORDER BY b.created_at DESC LIMIT ?`).all(limit) as BeneficiaryWithProject[];
}

export function getBeneficiary(id: string): BeneficiaryWithProject | undefined {
  return db.prepare(`${base} WHERE b.id = ?`).get(id) as BeneficiaryWithProject | undefined;
}

export function createBeneficiary(input: Omit<BeneficiaryRow, "id" | "created_at">) {
  const id = cuid("ben_");
  db.prepare(
    `INSERT INTO beneficiaries (id, full_name, national_id, phone, family_size, status, notes, project_id, created_at)
     VALUES (@id, @full_name, @national_id, @phone, @family_size, @status, @notes, @project_id, @created_at)`,
  ).run({ ...input, id, created_at: nowIso() });
  return id;
}

export function updateBeneficiary(id: string, input: Partial<Omit<BeneficiaryRow, "id" | "created_at">>) {
  const current = getBeneficiary(id);
  if (!current) return false;
  db.prepare(
    `UPDATE beneficiaries SET full_name=@full_name, phone=@phone, family_size=@family_size,
     status=@status, notes=@notes, project_id=@project_id WHERE id=@id`,
  ).run({ ...current, ...input });
  return true;
}

export function deleteBeneficiary(id: string) {
  return db.prepare(`DELETE FROM beneficiaries WHERE id = ?`).run(id).changes > 0;
}

/** Anonymous aggregate statistics only — safe for public consumption. */
export function aggregateBeneficiaryStats() {
  return db
    .prepare(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(family_size), 0) AS people_reached,
              COUNT(DISTINCT project_id) AS projects_served
       FROM beneficiaries WHERE status IN ('ASSISTED','ASSESSED')`,
    )
    .get() as { total: number; people_reached: number; projects_served: number };
}
