import { cuid, nowIso, slugify } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";
import type { ProgramRow } from "@/lib/types";

export interface ProgramWithCount extends ProgramRow {
  project_count: number; sector_slug: string | null; sector_name_en: string | null; sector_name_ar: string | null;
}

const selectWithJoins = `
  SELECT p.*, s.slug AS sector_slug, s.name_en AS sector_name_en, s.name_ar AS sector_name_ar,
    (SELECT COUNT(*) FROM projects pr WHERE pr.program_id = p.id AND pr.published = 1) AS project_count
  FROM programs p LEFT JOIN sectors s ON s.id = p.sector_id
`;

export async function listPublishedPrograms(): Promise<ProgramWithCount[]> {
  return await many(`${selectWithJoins} WHERE p.published = 1 ORDER BY p.created_at DESC`) as unknown as ProgramWithCount[];
}
export async function listAllPrograms(): Promise<ProgramWithCount[]> {
  return await many(`${selectWithJoins} ORDER BY p.created_at DESC`) as unknown as ProgramWithCount[];
}
export async function getProgramBySlug(slug: string, publishedOnly = true): Promise<ProgramWithCount | undefined> {
  const sql = publishedOnly ? `${selectWithJoins} WHERE p.slug = ? AND p.published = 1` : `${selectWithJoins} WHERE p.slug = ?`;
  return await one(sql, [slug]) as unknown as ProgramWithCount | undefined;
}
export async function getProgramById(id: string): Promise<ProgramWithCount | undefined> {
  return await one(`${selectWithJoins} WHERE p.id = ?`, [id]) as unknown as ProgramWithCount | undefined;
}
export async function listProgramsForSelect(): Promise<Array<{ id: string; title_en: string; title_ar: string; published: number }>> {
  return await many(`SELECT id, title_en, title_ar, published FROM programs ORDER BY title_en`) as unknown as Array<{ id: string; title_en: string; title_ar: string; published: number }>;
}
export async function createProgram(input: Omit<ProgramRow, "id" | "slug" | "created_at" | "updated_at">): Promise<string> {
  const id = cuid("prg_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  const now = nowIso();
  await run(`INSERT INTO programs (id, slug, title_en, title_ar, desc_en, desc_ar, objectives_en, objectives_ar, sector_id, status, published, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @objectives_en, @objectives_ar, @sector_id, @status, @published, @created_at, @updated_at)`,
    { ...input, id, slug, created_at: now, updated_at: now });
  return id;
}
export async function updateProgram(id: string, input: Partial<Omit<ProgramRow, "id" | "slug" | "created_at">>): Promise<boolean> {
  const current = await getProgramById(id);
  if (!current) return false;
  const merged = { ...current, ...input, updated_at: nowIso() };
  await run(`UPDATE programs SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
     objectives_en=@objectives_en, objectives_ar=@objectives_ar, sector_id=@sector_id, status=@status,
     published=@published, updated_at=@updated_at WHERE id=@id`, merged);
  return true;
}
export async function deleteProgram(id: string): Promise<boolean> {
  await run(`UPDATE projects SET program_id = NULL WHERE program_id = ?`, [id]);
  return (await run(`DELETE FROM programs WHERE id = ?`, [id])).changes > 0;
}
