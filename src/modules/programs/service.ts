import { db, cuid, nowIso, slugify } from "@/lib/db";
import type { ProgramRow } from "@/lib/types";

export interface ProgramWithCount extends ProgramRow {
  project_count: number;
  sector_slug: string | null;
  sector_name_en: string | null;
  sector_name_ar: string | null;
}

const selectWithJoins = `
  SELECT p.*, s.slug AS sector_slug, s.name_en AS sector_name_en, s.name_ar AS sector_name_ar,
    (SELECT COUNT(*) FROM projects pr WHERE pr.program_id = p.id AND pr.published = 1) AS project_count
  FROM programs p LEFT JOIN sectors s ON s.id = p.sector_id
`;

export function listPublishedPrograms(): ProgramWithCount[] {
  return db.prepare(`${selectWithJoins} WHERE p.published = 1 ORDER BY p.created_at DESC`).all() as ProgramWithCount[];
}

export function listAllPrograms(): ProgramWithCount[] {
  return db.prepare(`${selectWithJoins} ORDER BY p.created_at DESC`).all() as ProgramWithCount[];
}

export function getProgramBySlug(slug: string, publishedOnly = true): ProgramWithCount | undefined {
  const sql = publishedOnly
    ? `${selectWithJoins} WHERE p.slug = ? AND p.published = 1`
    : `${selectWithJoins} WHERE p.slug = ?`;
  return db.prepare(sql).get(slug) as ProgramWithCount | undefined;
}

export function getProgramById(id: string): ProgramWithCount | undefined {
  return db.prepare(`${selectWithJoins} WHERE p.id = ?`).get(id) as ProgramWithCount | undefined;
}

export function listProgramsForSelect() {
  return db.prepare(`SELECT id, title_en, title_ar, published FROM programs ORDER BY title_en`).all() as {
    id: string; title_en: string; title_ar: string; published: number;
  }[];
}

export function createProgram(input: Omit<ProgramRow, "id" | "slug" | "created_at" | "updated_at">) {
  const id = cuid("prg_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  db.prepare(
    `INSERT INTO programs (id, slug, title_en, title_ar, desc_en, desc_ar, objectives_en, objectives_ar, sector_id, status, published, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @objectives_en, @objectives_ar, @sector_id, @status, @published, @created_at, @updated_at)`,
  ).run({ ...input, id, slug, created_at: nowIso(), updated_at: nowIso() });
  return id;
}

export function updateProgram(id: string, input: Partial<Omit<ProgramRow, "id" | "slug" | "created_at">>) {
  const current = getProgramById(id);
  if (!current) return false;
  const merged = { ...current, ...input, updated_at: nowIso() };
  db.prepare(
    `UPDATE programs SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
     objectives_en=@objectives_en, objectives_ar=@objectives_ar, sector_id=@sector_id, status=@status,
     published=@published, updated_at=@updated_at WHERE id=@id`,
  ).run(merged);
  return true;
}

export function deleteProgram(id: string) {
  db.prepare(`UPDATE projects SET program_id = NULL WHERE program_id = ?`).run(id);
  return db.prepare(`DELETE FROM programs WHERE id = ?`).run(id).changes > 0;
}
