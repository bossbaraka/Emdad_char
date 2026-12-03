import { db } from "@/lib/db";
import type { OrganizationRow, PartnerRow, SectorRow } from "./types";
import type { SectorRow as Sector } from "@/lib/types";

export function getOrganization(): OrganizationRow | undefined {
  return db.prepare(`SELECT * FROM organizations LIMIT 1`).get() as OrganizationRow | undefined;
}

export function listSectors(): Sector[] {
  return db.prepare(`SELECT * FROM sectors ORDER BY name_en`).all() as Sector[];
}

export function listPartners(): PartnerRow[] {
  return db.prepare(`SELECT * FROM partners ORDER BY name_en`).all() as PartnerRow[];
}

export function saveOrganization(input: Omit<OrganizationRow, "id" | "updated_at">) {
  const existing = getOrganization();
  if (existing) {
    db.prepare(
      `UPDATE organizations SET name_en=@name_en, name_ar=@name_ar, mission_en=@mission_en, mission_ar=@mission_ar,
       vision_en=@vision_en, vision_ar=@vision_ar, email=@email, phone=@phone, address_en=@address_en,
       address_ar=@address_ar, updated_at=@updated_at WHERE id=@id`,
    ).run({ ...input, id: existing.id, updated_at: new Date().toISOString() });
    return existing.id;
  }
  const id = "org_main";
  db.prepare(
    `INSERT INTO organizations (id, name_en, name_ar, mission_en, mission_ar, vision_en, vision_ar, email, phone, address_en, address_ar, updated_at)
     VALUES (@id, @name_en, @name_ar, @mission_en, @mission_ar, @vision_en, @vision_ar, @email, @phone, @address_en, @address_ar, @updated_at)`,
  ).run({ ...input, id, updated_at: new Date().toISOString() });
  return id;
}
