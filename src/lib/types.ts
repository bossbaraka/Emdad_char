export type Status = "DRAFT" | "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";

export interface OrganizationRow {
  id: string;
  name_en: string; name_ar: string;
  mission_en: string; mission_ar: string;
  vision_en: string; vision_ar: string;
  email: string; phone: string;
  address_en: string; address_ar: string;
  updated_at: string;
}

export interface SectorRow { id: string; slug: string; name_en: string; name_ar: string }

export interface ProgramRow {
  id: string; slug: string; title_en: string; title_ar: string;
  desc_en: string; desc_ar: string; objectives_en: string; objectives_ar: string;
  sector_id: string | null; status: string; published: number;
  created_at: string; updated_at: string;
}

export interface ProjectRow {
  id: string; slug: string; title_en: string; title_ar: string;
  desc_en: string; desc_ar: string;
  sector_id: string | null; program_id: string | null;
  location: string; start_date: string | null; end_date: string | null;
  status: string; target_beneficiaries: number;
  budget: number; raised: number; spent: number; verified_spent: number;
  progress: number; image_url: string | null; published: number;
  created_at: string; updated_at: string;
}

export interface CampaignRow {
  id: string; slug: string; title_en: string; title_ar: string;
  desc_en: string; desc_ar: string; target: number;
  deadline: string | null; status: string; image_url: string | null;
  project_id: string | null; created_at: string;
}

export interface DonationRow {
  id: string; amount: number; currency: string; type: string; status: string;
  donor_id: string | null; donor_name: string | null; donor_email: string | null;
  project_id: string | null; campaign_id: string | null; payment_id: string | null;
  checkout_session_id: string | null; idempotency_key: string | null;
  refunded_amount: number; receipt_sent: number;
  receipt_attempted_at: string | null; receipt_sent_at: string | null; reference: string;
  created_at: string; updated_at: string;
}

export interface PaymentRow {
  id: string; stripe_id: string; amount: number; currency: string;
  status: string; type: string; created_at: string;
}

export interface BeneficiaryRow {
  id: string; full_name: string; national_id: string; phone: string;
  family_size: number; status: string; notes: string | null;
  project_id: string | null; created_at: string;
}

export interface ArticleRow {
  id: string; slug: string; title_en: string; title_ar: string;
  excerpt_en: string; excerpt_ar: string; body_en: string; body_ar: string;
  category: string; tags: string; image_url: string | null;
  status: string; author_id: string | null; published_at: string | null;
  created_at: string; updated_at: string;
}

export interface UserRow {
  id: string; email: string; password_hash: string; name: string;
  role_id: string; active: number; created_at: string;
}

export interface SessionUser {
  id: string; email: string; name: string; role: string;
  roleLabelEn: string; roleLabelAr: string; permissions: string[];
}
