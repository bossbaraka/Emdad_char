import { db, cuid, nowIso, slugify } from "@/lib/db";
import type { CampaignRow } from "@/lib/types";

export interface CampaignWithMeta extends CampaignRow {
  project_title_en: string | null;
  project_title_ar: string | null;
  project_slug: string | null;
  raised: number;
}

const base = `
  SELECT c.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar, p.slug AS project_slug,
    (SELECT COALESCE(SUM(CASE WHEN d.status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN d.amount - d.refunded_amount ELSE 0 END), 0) FROM donations d WHERE d.campaign_id = c.id) AS raised
  FROM campaigns c LEFT JOIN projects p ON p.id = c.project_id
`;

export function listPublicCampaigns(): CampaignWithMeta[] {
  return db.prepare(`${base} WHERE c.status IN ('ACTIVE','COMPLETED') ORDER BY c.created_at DESC`).all() as CampaignWithMeta[];
}

export function listActiveCampaigns(limit = 3): CampaignWithMeta[] {
  return db.prepare(`${base} WHERE c.status = 'ACTIVE' ORDER BY c.created_at DESC LIMIT ?`).all(limit) as CampaignWithMeta[];
}

export function listAllCampaigns(): CampaignWithMeta[] {
  return db.prepare(`${base} ORDER BY c.created_at DESC`).all() as CampaignWithMeta[];
}

export function getCampaignBySlug(slug: string): CampaignWithMeta | undefined {
  return db.prepare(`${base} WHERE c.slug = ?`).get(slug) as CampaignWithMeta | undefined;
}

export function getCampaignById(id: string): CampaignWithMeta | undefined {
  return db.prepare(`${base} WHERE c.id = ?`).get(id) as CampaignWithMeta | undefined;
}

export function getCampaignsForProject(projectId: string): CampaignWithMeta[] {
  return db.prepare(`${base} WHERE c.project_id = ? AND c.status != 'DRAFT'`).all(projectId) as CampaignWithMeta[];
}

export function listCampaignsForSelect() {
  return db.prepare(`SELECT id, title_en, title_ar FROM campaigns WHERE status = 'ACTIVE' ORDER BY title_en`).all() as {
    id: string; title_en: string; title_ar: string;
  }[];
}

export function createCampaign(input: Omit<CampaignRow, "id" | "slug" | "created_at">) {
  const id = cuid("cmp_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  db.prepare(
    `INSERT INTO campaigns (id, slug, title_en, title_ar, desc_en, desc_ar, target, deadline, status, image_url, project_id, created_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @target, @deadline, @status, @image_url, @project_id, @created_at)`,
  ).run({ ...input, id, slug, created_at: nowIso() });
  return id;
}

export function updateCampaign(id: string, input: Partial<Omit<CampaignRow, "id" | "slug" | "created_at">>) {
  const current = getCampaignById(id);
  if (!current) return false;
  const merged = { ...current, ...input };
  db.prepare(
    `UPDATE campaigns SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
     target=@target, deadline=@deadline, status=@status, image_url=@image_url, project_id=@project_id WHERE id=@id`,
  ).run(merged);
  return true;
}

export function deleteCampaign(id: string) {
  return db.prepare(`DELETE FROM campaigns WHERE id = ?`).run(id).changes > 0;
}
