import { cuid, nowIso } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";

export interface ReportRow {
  id: string; title_en: string; title_ar: string; type: string;
  project_id: string | null; file_url: string | null; published: number; created_at: string;
}

export async function listPublicReports(): Promise<Array<ReportRow & { project_title_en: string | null; project_title_ar: string | null }>> {
  return await many(`SELECT r.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar
       FROM reports r LEFT JOIN projects p ON p.id = r.project_id
       WHERE r.published = 1 ORDER BY r.created_at DESC`) as unknown as Array<ReportRow & { project_title_en: string | null; project_title_ar: string | null }>;
}
export async function listAllReports(): Promise<ReportRow[]> {
  return await many(`SELECT * FROM reports ORDER BY created_at DESC`) as unknown as ReportRow[];
}
export async function createReport(input: Omit<ReportRow, "id" | "created_at">): Promise<string> {
  const id = cuid("rpt_");
  await run(`INSERT INTO reports (id, title_en, title_ar, type, project_id, file_url, published, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [id, input.title_en, input.title_ar, input.type, input.project_id, input.file_url, input.published, nowIso()]);
  return id;
}
export async function updateReport(id: string, input: Partial<Omit<ReportRow, "id" | "created_at">>): Promise<boolean> {
  const current = await one(`SELECT * FROM reports WHERE id = ?`, [id]) as unknown as ReportRow | undefined;
  if (!current) return false;
  await run(`UPDATE reports SET title_en=@title_en, title_ar=@title_ar, type=@type, project_id=@project_id,
     file_url=@file_url, published=@published WHERE id=@id`, { ...current, ...input });
  return true;
}
export async function deleteReport(id: string): Promise<boolean> {
  return (await run(`DELETE FROM reports WHERE id = ?`, [id])).changes > 0;
}

export async function impactSummary() {
  const [projects, beneficiaries, bySector] = await Promise.all([
    one(`SELECT COUNT(*) AS total,
              COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) AS active,
              COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) AS completed,
              COALESCE(SUM(budget), 0) AS budget,
              COALESCE(SUM(raised), 0) AS raised,
              COALESCE(SUM(CASE WHEN verified_spent = 1 THEN spent ELSE 0 END), 0) AS verified_spent,
              COALESCE(SUM(target_beneficiaries), 0) AS target_beneficiaries
       FROM projects WHERE published = 1`),
    one(`SELECT COUNT(*) AS total, COALESCE(SUM(family_size), 0) AS people FROM beneficiaries`),
    many(`SELECT s.slug, s.name_en, s.name_ar,
              COUNT(p.id) AS projects,
              COALESCE(SUM(p.target_beneficiaries), 0) AS beneficiaries,
              COALESCE(SUM(p.raised), 0) AS raised
       FROM sectors s LEFT JOIN projects p ON p.sector_id = s.id AND p.published = 1
       GROUP BY s.id ORDER BY projects DESC`),
  ]);
  return {
    projects: projects as { total: number; active: number; completed: number; budget: number; raised: number; verified_spent: number; target_beneficiaries: number },
    beneficiaries: beneficiaries as { total: number; people: number },
    bySector: bySector as Array<{ slug: string; name_en: string; name_ar: string; projects: number; beneficiaries: number; raised: number }>,
  };
}

export async function transparencyTable() {
  return await many(`SELECT p.id, p.slug, p.title_en, p.title_ar, p.status, p.budget, p.raised, p.spent,
              p.verified_spent, p.target_beneficiaries, p.progress, p.start_date, p.end_date,
              s.name_en AS sector_name_en, s.name_ar AS sector_name_ar
       FROM projects p LEFT JOIN sectors s ON s.id = p.sector_id
       WHERE p.published = 1 ORDER BY p.raised DESC`) as unknown as Array<{
    id: string; slug: string; title_en: string; title_ar: string; status: string;
    budget: number; raised: number; spent: number; verified_spent: number;
    target_beneficiaries: number; progress: number; start_date: string | null; end_date: string | null;
    sector_name_en: string | null; sector_name_ar: string | null;
  }>;
}
