import { db, cuid, nowIso, slugify } from "@/lib/db";
import type { ProjectRow } from "@/lib/types";

export interface ProjectWithMeta extends ProjectRow {
  sector_name_en: string | null;
  sector_name_ar: string | null;
  sector_slug: string | null;
  program_title_en: string | null;
  program_title_ar: string | null;
  program_slug: string | null;
}

const base = `
  SELECT p.*, s.name_en AS sector_name_en, s.name_ar AS sector_name_ar, s.slug AS sector_slug,
    pg.title_en AS program_title_en, pg.title_ar AS program_title_ar, pg.slug AS program_slug
  FROM projects p
  LEFT JOIN sectors s ON s.id = p.sector_id
  LEFT JOIN programs pg ON pg.id = p.program_id
`;

export function listPublishedProjects(sectorSlug?: string): ProjectWithMeta[] {
  if (sectorSlug) {
    return db.prepare(`${base} WHERE p.published = 1 AND s.slug = ? ORDER BY p.created_at DESC`).all(sectorSlug) as ProjectWithMeta[];
  }
  return db.prepare(`${base} WHERE p.published = 1 ORDER BY p.created_at DESC`).all() as ProjectWithMeta[];
}

export function listProjectsByProgram(programId: string, publishedOnly = true): ProjectWithMeta[] {
  const sql = publishedOnly
    ? `${base} WHERE p.program_id = ? AND p.published = 1 ORDER BY p.created_at DESC`
    : `${base} WHERE p.program_id = ? ORDER BY p.created_at DESC`;
  return db.prepare(sql).all(programId) as ProjectWithMeta[];
}

export function listAllProjects(): ProjectWithMeta[] {
  return db.prepare(`${base} ORDER BY p.created_at DESC`).all() as ProjectWithMeta[];
}

export function getProjectBySlug(slug: string, publishedOnly = true): ProjectWithMeta | undefined {
  const sql = publishedOnly ? `${base} WHERE p.slug = ? AND p.published = 1` : `${base} WHERE p.slug = ?`;
  return db.prepare(sql).get(slug) as ProjectWithMeta | undefined;
}

export function getProjectById(id: string): ProjectWithMeta | undefined {
  return db.prepare(`${base} WHERE p.id = ?`).get(id) as ProjectWithMeta | undefined;
}

export function listProjectsForSelect() {
  return db.prepare(`SELECT id, title_en, title_ar, raised, budget FROM projects WHERE published = 1 ORDER BY title_en`).all() as {
    id: string; title_en: string; title_ar: string; raised: number; budget: number;
  }[];
}

export interface ProjectInput {
  title_en: string; title_ar: string; desc_en: string; desc_ar: string;
  sector_id: string | null; program_id: string | null; location: string;
  start_date: string | null; end_date: string | null; status: string;
  target_beneficiaries: number; budget: number; spent: number; progress: number;
  image_url: string | null; published: number;
}

export function createProject(input: ProjectInput) {
  const id = cuid("prj_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  db.prepare(
    `INSERT INTO projects (id, slug, title_en, title_ar, desc_en, desc_ar, sector_id, program_id, location,
      start_date, end_date, status, target_beneficiaries, budget, raised, spent, verified_spent, progress,
      image_url, published, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @sector_id, @program_id, @location,
      @start_date, @end_date, @status, @target_beneficiaries, @budget, 0, @spent, 0, @progress,
      @image_url, @published, @created_at, @updated_at)`,
  ).run({ ...input, id, slug, created_at: nowIso(), updated_at: nowIso() });
  return id;
}

export function updateProject(id: string, input: Partial<ProjectInput>) {
  const current = getProjectById(id);
  if (!current) return false;
  const merged = { ...current, ...input, updated_at: nowIso() };
  const verifiedSpent = input.spent !== undefined && input.spent !== current.spent ? 0 : current.verified_spent;
  db.prepare(
    `UPDATE projects SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
      sector_id=@sector_id, program_id=@program_id, location=@location, start_date=@start_date,
      end_date=@end_date, status=@status, target_beneficiaries=@target_beneficiaries, budget=@budget,
      spent=@spent, verified_spent=@verified_spent, progress=@progress, image_url=@image_url,
      published=@published, updated_at=@updated_at
     WHERE id=@id`,
  ).run({ ...merged, verified_spent: verifiedSpent });
  return true;
}

/** Finance-only verification. General project edits can never set this flag. */
export function verifyProjectSpend(id: string, spent: number) {
  return db.transaction(() => {
    const current = getProjectById(id);
    if (!current) return false;
    db.prepare(`UPDATE projects SET spent = ?, verified_spent = 1, updated_at = ? WHERE id = ?`)
      .run(spent, nowIso(), id);
    return true;
  })();
}

export function deleteProject(id: string) {
  return db.prepare(`DELETE FROM projects WHERE id = ?`).run(id).changes > 0;
}

/** Recomputes the cached `raised` figure from confirmed donations only. */
export function recalcProjectRaised(projectId: string) {
  const row = db
    .prepare(`SELECT COALESCE(SUM(CASE WHEN status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN amount - refunded_amount ELSE 0 END), 0) AS total FROM donations WHERE project_id = ?`)
    .get(projectId) as { total: number };
  db.prepare(`UPDATE projects SET raised = ? WHERE id = ?`).run(row.total, projectId);
  return row.total;
}

export function listProjectActivities(projectId: string) {
  return db.prepare(`SELECT * FROM activities WHERE project_id = ? ORDER BY title_en`).all(projectId) as Array<{
    id: string; title_en: string; title_ar: string; desc_en: string; desc_ar: string; status: string;
  }>;
}

export function listProjectReports(projectId: string) {
  return db
    .prepare(`SELECT * FROM reports WHERE project_id = ? AND published = 1 ORDER BY created_at DESC`)
    .all(projectId) as Array<{ id: string; title_en: string; title_ar: string; type: string; file_url: string | null; created_at: string }>;
}
