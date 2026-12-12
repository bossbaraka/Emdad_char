import { cuid, nowIso, slugify } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";
import type { CampaignRow } from "@/lib/types";

export interface CampaignWithMeta extends CampaignRow {
  project_title_en: string | null; project_title_ar: string | null; project_slug: string | null; raised: number;
}

const base = `
  SELECT c.*, p.title_en AS project_title_en, p.title_ar AS project_title_ar, p.slug AS project_slug,
    (SELECT COALESCE(SUM(CASE WHEN d.status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN d.amount - d.refunded_amount ELSE 0 END), 0) FROM donations d WHERE d.campaign_id = c.id) AS raised
  FROM campaigns c LEFT JOIN projects p ON p.id = c.project_id
`;

export async function listPublicCampaigns(): Promise<CampaignWithMeta[]> {
  return await many(`${base} WHERE c.status IN ('ACTIVE','COMPLETED') ORDER BY c.created_at DESC`) as unknown as CampaignWithMeta[];
}
export async function listActiveCampaigns(limit = 3): Promise<CampaignWithMeta[]> {
  return await many(`${base} WHERE c.status = 'ACTIVE' ORDER BY c.created_at DESC LIMIT ?`, [limit]) as unknown as CampaignWithMeta[];
}
export async function listAllCampaigns(): Promise<CampaignWithMeta[]> {
  return await many(`${base} ORDER BY c.created_at DESC`) as unknown as CampaignWithMeta[];
}
export async function getCampaignBySlug(slug: string): Promise<CampaignWithMeta | undefined> {
  return await one(`${base} WHERE c.slug = ?`, [slug]) as unknown as CampaignWithMeta | undefined;
}
export async function getCampaignById(id: string): Promise<CampaignWithMeta | undefined> {
  return await one(`${base} WHERE c.id = ?`, [id]) as unknown as CampaignWithMeta | undefined;
}
export async function getCampaignsForProject(projectId: string): Promise<CampaignWithMeta[]> {
  return await many(`${base} WHERE c.project_id = ? AND c.status != 'DRAFT'`, [projectId]) as unknown as CampaignWithMeta[];
}
export async function listCampaignsForSelect(): Promise<Array<{ id: string; title_en: string; title_ar: string }>> {
  return await many(`SELECT id, title_en, title_ar FROM campaigns WHERE status = 'ACTIVE' ORDER BY title_en`) as unknown as Array<{ id: string; title_en: string; title_ar: string }>;
}
export async function createCampaign(input: Omit<CampaignRow, "id" | "slug" | "created_at">): Promise<string> {
  const id = cuid("cmp_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  await run(`INSERT INTO campaigns (id, slug, title_en, title_ar, desc_en, desc_ar, target, deadline, status, image_url, project_id, created_at)
     VALUES (@id, @slug, @title_en, @title_ar, @desc_en, @desc_ar, @target, @deadline, @status, @image_url, @project_id, @created_at)`,
    { ...input, id, slug, created_at: nowIso() });
  return id;
}
export async function updateCampaign(id: string, input: Partial<Omit<CampaignRow, "id" | "slug" | "created_at">>): Promise<boolean> {
  const current = await getCampaignById(id);
  if (!current) return false;
  await run(`UPDATE campaigns SET title_en=@title_en, title_ar=@title_ar, desc_en=@desc_en, desc_ar=@desc_ar,
     target=@target, deadline=@deadline, status=@status, image_url=@image_url, project_id=@project_id WHERE id=@id`, { ...current, ...input });
  return true;
}
export async function deleteCampaign(id: string): Promise<boolean> {
  return (await run(`DELETE FROM campaigns WHERE id = ?`, [id])).changes > 0;
}
