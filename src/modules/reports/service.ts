import { db, nowIso } from "@/lib/db";

export interface ReportRow {
  id: string; title_en: string; title_ar: string; type: string;
  project_id: string | null; file_url: string | null; published: number; created_at: string;
}

export function listPublicReports(): Array<ReportRow & { project_title_en: string | null; project_title_ar: string | null }> {
  return db
    .prepare(
      `SELECT r.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar
       FROM reports r LEFT JOIN projects p ON p.id = r.project_id
       WHERE r.published = 1 ORDER BY r.created_at DESC`,
    )
    .all() as Array<ReportRow & { project_title_en: string | null; project_title_ar: string | null }>;
}

export function listAllReports(): ReportRow[] {
  return db.prepare(`SELECT * FROM reports ORDER BY created_at DESC`).all() as ReportRow[];
}

export function createReport(input: Omit<ReportRow, "id" | "created_at">) {
  const id = `rpt_${Date.now().toString(36)}`;
  db.prepare(
    `INSERT INTO reports (id, title_en, title_ar, type, project_id, file_url, published, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.title_en, input.title_ar, input.type, input.project_id, input.file_url, input.published, nowIso());
  return id;
}

export function updateReport(id: string, input: Partial<Omit<ReportRow, "id" | "created_at">>) {
  const current = db.prepare(`SELECT * FROM reports WHERE id = ?`).get(id) as ReportRow | undefined;
  if (!current) return false;
  const merged = { ...current, ...input };
  db.prepare(
    `UPDATE reports SET title_en=@title_en, title_ar=@title_ar, type=@type, project_id=@project_id,
     file_url=@file_url, published=@published WHERE id=@id`,
  ).run(merged);
  return true;
}

export function deleteReport(id: string) {
  return db.prepare(`DELETE FROM reports WHERE id = ?`).run(id).changes > 0;
}

/**
 * Impact read model for the public transparency page. Only verified spend is
 * aggregated; unverified amounts are reported separately and never mixed in.
 */
export function impactSummary() {
  const projects = db
    .prepare(
      `SELECT COUNT(*) AS total,
              COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) AS active,
              COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) AS completed,
              COALESCE(SUM(budget), 0) AS budget,
              COALESCE(SUM(raised), 0) AS raised,
              COALESCE(SUM(CASE WHEN verified_spent = 1 THEN spent ELSE 0 END), 0) AS verified_spent,
              COALESCE(SUM(target_beneficiaries), 0) AS target_beneficiaries
       FROM projects WHERE published = 1`,
    )
    .get() as {
    total: number; active: number; completed: number; budget: number;
    raised: number; verified_spent: number; target_beneficiaries: number;
  };

  const beneficiaries = db
    .prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(family_size), 0) AS people FROM beneficiaries`)
    .get() as { total: number; people: number };

  const bySector = db
    .prepare(
      `SELECT s.slug, s.name_en, s.name_ar,
              COUNT(p.id) AS projects,
              COALESCE(SUM(p.target_beneficiaries), 0) AS beneficiaries,
              COALESCE(SUM(p.raised), 0) AS raised
       FROM sectors s LEFT JOIN projects p ON p.sector_id = s.id AND p.published = 1
       GROUP BY s.id ORDER BY projects DESC`,
    )
    .all() as Array<{ slug: string; name_en: string; name_ar: string; projects: number; beneficiaries: number; raised: number }>;

  return { projects, beneficiaries, bySector };
}

export function transparencyTable() {
  return db
    .prepare(
      `SELECT p.id, p.slug, p.title_en, p.title_ar, p.status, p.budget, p.raised, p.spent,
              p.verified_spent, p.target_beneficiaries, p.progress, p.start_date, p.end_date,
              s.name_en AS sector_name_en, s.name_ar AS sector_name_ar
       FROM projects p LEFT JOIN sectors s ON s.id = p.sector_id
       WHERE p.published = 1 ORDER BY p.raised DESC`,
    )
    .all() as Array<{
    id: string; slug: string; title_en: string; title_ar: string; status: string;
    budget: number; raised: number; spent: number; verified_spent: number;
    target_beneficiaries: number; progress: number; start_date: string | null; end_date: string | null;
    sector_name_en: string | null; sector_name_ar: string | null;
  }>;
}
