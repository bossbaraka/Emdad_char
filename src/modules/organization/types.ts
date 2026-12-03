export type { OrganizationRow, SectorRow } from "@/lib/types";

export interface PartnerRow {
  id: string;
  name_en: string; name_ar: string;
  desc_en: string; desc_ar: string;
  logo_url: string | null;
  category: string;
  website: string | null;
}
