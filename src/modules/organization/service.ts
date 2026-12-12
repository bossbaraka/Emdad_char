import { many, one, run } from "@/lib/data-access";
import type { OrganizationRow, PartnerRow, SectorRow } from "./types";
import type { SectorRow as Sector } from "@/lib/types";

export async function getOrganization(): Promise<OrganizationRow | undefined> {
  return await one("SELECT * FROM organizations LIMIT 1") as unknown as OrganizationRow | undefined;
}

export async function listSectors(): Promise<Sector[]> {
  return await many("SELECT * FROM sectors ORDER BY name_en") as unknown as Sector[];
}

export async function listPartners(): Promise<PartnerRow[]> {
  return await many("SELECT * FROM partners ORDER BY name_en") as unknown as PartnerRow[];
}

export async function saveOrganization(input: Omit<OrganizationRow, "id" | "updated_at">): Promise<string> {
  const existing = await getOrganization();
  const updatedAt = new Date().toISOString();
  if (existing) {
    await run(
      `UPDATE organizations SET name_en=@name_en, name_ar=@name_ar, mission_en=@mission_en, mission_ar=@mission_ar,
       vision_en=@vision_en, vision_ar=@vision_ar, email=@email, phone=@phone, address_en=@address_en,
       address_ar=@address_ar, updated_at=@updated_at WHERE id=@id`,
      { ...input, id: existing.id, updated_at: updatedAt },
    );
    return existing.id;
  }
  const id = "org_main";
  await run(
    `INSERT INTO organizations (id, name_en, name_ar, mission_en, mission_ar, vision_en, vision_ar, email, phone, address_en, address_ar, updated_at)
     VALUES (@id, @name_en, @name_ar, @mission_en, @mission_ar, @vision_en, @vision_ar, @email, @phone, @address_en, @address_ar, @updated_at)`,
    { ...input, id, updated_at: updatedAt },
  );
  return id;
}
