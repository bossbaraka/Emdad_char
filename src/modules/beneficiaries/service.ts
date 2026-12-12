import { cuid, nowIso } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";
import type { BeneficiaryRow } from "@/lib/types";

export interface BeneficiaryWithProject extends BeneficiaryRow {
  project_title_en: string | null; project_title_ar: string | null;
}

const base = `SELECT b.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar
  FROM beneficiaries b LEFT JOIN projects p ON p.id = b.project_id`;

/** Restricted internal read model — only call behind beneficiaries.view. */
export async function listBeneficiaries(limit = 200): Promise<BeneficiaryWithProject[]> {
  return await many(`${base} ORDER BY b.created_at DESC LIMIT ?`, [limit]) as unknown as BeneficiaryWithProject[];
}
export async function getBeneficiary(id: string): Promise<BeneficiaryWithProject | undefined> {
  return await one(`${base} WHERE b.id = ?`, [id]) as unknown as BeneficiaryWithProject | undefined;
}
export async function createBeneficiary(input: Omit<BeneficiaryRow, "id" | "created_at">): Promise<string> {
  const id = cuid("ben_");
  await run(`INSERT INTO beneficiaries (id, full_name, national_id, phone, family_size, status, notes, project_id, created_at)
     VALUES (@id, @full_name, @national_id, @phone, @family_size, @status, @notes, @project_id, @created_at)`,
    { ...input, id, created_at: nowIso() });
  return id;
}
export async function updateBeneficiary(id: string, input: Partial<Omit<BeneficiaryRow, "id" | "created_at">>): Promise<boolean> {
  const current = await getBeneficiary(id);
  if (!current) return false;
  await run(`UPDATE beneficiaries SET full_name=@full_name, phone=@phone, family_size=@family_size,
     status=@status, notes=@notes, project_id=@project_id WHERE id=@id`, { ...current, ...input });
  return true;
}
export async function deleteBeneficiary(id: string): Promise<boolean> {
  return (await run(`DELETE FROM beneficiaries WHERE id = ?`, [id])).changes > 0;
}
export async function aggregateBeneficiaryStats() {
  return await one(`SELECT COUNT(*) AS total,
              COALESCE(SUM(family_size), 0) AS people_reached,
              COUNT(DISTINCT project_id) AS projects_served
       FROM beneficiaries WHERE status IN ('ASSISTED','ASSESSED')`) as {
    total: number; people_reached: number; projects_served: number;
  };
}
