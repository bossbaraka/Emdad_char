import { db, cuid, nowIso, slugify } from "@/lib/db";
import { inTransaction, many, one, run } from "@/lib/data-access";
import type { ProjectRow } from "@/lib/types";

export interface ProjectWithMeta extends ProjectRow {
  sector_name_en: string | null; sector_name_ar: string | null; sector_slug: string | null;
  program_title_en: string | null; program_title_ar: string | null; program_slug: string | null;
}

const base = `
  SELECT p.*, s.name_en AS sector_name_en, s.name_ar AS sector_name_ar, s.slug AS sector_slug,
    pg.title_en AS program_title_en, pg.title_ar AS program_title_ar, pg.slug AS program_slug
  FROM projects p LEFT JOIN sectors s ON s.id = p.sector_id LEFT JOIN programs pg ON pg.id = p.program_id
`;

export async function listPublishedProjects(sectorSlug?: string): Promise<ProjectWithMeta[]> {
  const sql = sectorSlug
    ? `${base} WHERE p.published = 1 AND s.slug = ? ORDER BY p.created_at DESC`
    : `${base} WHERE p.published = 1 ORDER BY p.created_at DESC`;
  return await many(sql, sectorSlug ? [sectorSlug] : []) as unknown as ProjectWithMeta[];
}
export async function listProjectsByProgram(programId: string, publishedOnly = true): Promise<ProjectWithMeta[]> {
  const sql = publishedOnly ? `${base} WHERE p.program_id = ? AND p.published = 1 ORDER BY p.created_at DESC` : `${base} WHERE p.program_id = ? ORDER BY p.created_at DESC`;
  return await many(sql, [programId]) as unknown as ProjectWithMeta[];
}
export async function listAllProjects(): Promise<ProjectWithMeta[]> {
  return await many(`${base} ORDER BY p.created_at DESC`) as unknown as ProjectWithMeta[];
}
export async function getProjectBySlug(slug: string, publishedOnly = true): Promise<ProjectWithMeta | undefined> {
  const sql = publishedOnly ? `${base} WHERE p.slug = ? AND p.published = 1` : `${base} WHERE p.slug = ?`;
  return await one(sql, [slug]) as unknown as ProjectWithMeta | undefined;
}
export async function getProjectById(id: string): Promise<ProjectWithMeta | undefined> {
  return await one(`${base} WHERE p.id = ?`, [id]) as unknown as ProjectWithMeta | undefined;
}
export async function listProjectsForSelect() {
  return await many(`SELECT id, title_en, title_ar, raised, budget FROM projects WHERE published = 1 ORDER BY title_en`) as unknown as Array<{
    id: string; title_en: string; title_ar: string; raised: number; budget: number;
  }>;
}

export interface ProjectInput {
  title_en: string; title_ar: string; desc_en: string; desc_ar: string;
  sector_id: string | null; program_id: string | null; location: string;
  start_date: string | null; end_date: string | null; status: string;
  target_beneficiaries: number; budget: number; spent: number; progress: number;
  image_url: string | null; published: number;
}

export async function createProject(input: ProjectInput): Promise<string> {
  const id = cuid("prj_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  const now = nowIso();
  await run(`INSERT INTO projects (id, slug, title_en, title_ar, desc_en, desc_ar, sector_id, program_id, location,
      start_date, end_date, status, target_beneficiaries, budget, raised, spent, verified_spent, progress,
      image_url, published, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @sector_id, @program_id, @location,
      @start_date, @end_date, @status, @target_beneficiaries, @budget, 0, @spent, 0, @progress,
      @image_url, @published, @created_at, @updated_at)`,
    { ...input, id, slug, created_at: now, updated_at: now });
  return id;
}
export async function updateProject(id: string, input: Partial<ProjectInput>): Promise<boolean> {
  const current = await getProjectById(id);
  if (!current) return false;
  const merged = { ...current, ...input, updated_at: nowIso() };
  const verifiedSpent = input.spent !== undefined && input.spent !== current.spent ? 0 : current.verified_spent;
  await run(`UPDATE projects SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
      sector_id=@sector_id, program_id=@program_id, location=@location, start_date=@start_date,
      end_date=@end_date, status=@status, target_beneficiaries=@target_beneficiaries, budget=@budget,
      spent=@spent, verified_spent=@verified_spent, progress=@progress, image_url=@image_url,
      published=@published, updated_at=@updated_at WHERE id=@id`, { ...merged, verified_spent: verifiedSpent });
  return true;
}
export async function verifyProjectSpend(id: string, spent: number): Promise<boolean> {
  return inTransaction(async () => {
    if (!await getProjectById(id)) return false;
    await run(`UPDATE projects SET spent = ?, verified_spent = 1, updated_at = ? WHERE id = ?`, [spent, nowIso(), id]);
    return true;
  });
}
export async function deleteProject(id: string): Promise<boolean> {
  return (await run(`DELETE FROM projects WHERE id = ?`, [id])).changes > 0;
}
export function recalcProjectRaised(projectId: string): number | Promise<number> {
  // Preserve the synchronous SQLite path for the still-unmigrated payment lifecycle.
  // PostgreSQL callers must await the promise; the payments module is being ported next.
  if (!process.env.DATABASE_URL) {
    const row = db.prepare(`SELECT COALESCE(SUM(CASE WHEN status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN amount - refunded_amount ELSE 0 END), 0) AS total FROM donations WHERE project_id = ?`).get(projectId) as { total: number };
    db.prepare(`UPDATE projects SET raised = ? WHERE id = ?`).run(row.total, projectId);
    return row.total;
  }
  return (async () => {
    const row = await one<{ total: number }>(`SELECT COALESCE(SUM(CASE WHEN status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN amount - refunded_amount ELSE 0 END), 0) AS total FROM donations WHERE project_id = ?`, [projectId]);
    const total = Number(row?.total ?? 0);
    await run(`UPDATE projects SET raised = ? WHERE id = ?`, [total, projectId]);
    return total;
  })();
}
export async function listProjectActivities(projectId: string) {
  return await many(`SELECT * FROM activities WHERE project_id = ? ORDER BY title_en`, [projectId]) as unknown as Array<{
    id: string; title_en: string; title_ar: string; desc_en: string; desc_ar: string; status: string;
  }>;
}
export async function listProjectReports(projectId: string) {
  return await many(`SELECT * FROM reports WHERE project_id = ? AND published = 1 ORDER BY created_at DESC`, [projectId]) as unknown as Array<{
    id: string; title_en: string; title_ar: string; type: string; file_url: string | null; created_at: string;
  }>;
}
