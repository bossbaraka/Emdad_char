/**
 * Permission catalogue. Keys are stable identifiers used in the database and in
 * server-side guards. Adding a permission is a data change, never a schema change.
 */
export const PERMISSIONS = [
  { key: "projects.create", labelEn: "Create projects", labelAr: "إنشاء مشاريع" },
  { key: "projects.update", labelEn: "Update projects", labelAr: "تعديل المشاريع" },
  { key: "projects.publish", labelEn: "Publish projects", labelAr: "نشر المشاريع" },
  { key: "projects.verify_spend", labelEn: "Verify project spend", labelAr: "اعتماد إنفاق المشاريع" },
  { key: "programs.manage", labelEn: "Manage programs", labelAr: "إدارة البرامج" },
  { key: "campaigns.manage", labelEn: "Manage campaigns", labelAr: "إدارة الحملات" },
  { key: "donations.view", labelEn: "View donations", labelAr: "عرض التبرعات" },
  { key: "donations.refund", labelEn: "Refund donations", labelAr: "استرداد التبرعات" },
  { key: "reports.manage", labelEn: "Manage reports", labelAr: "إدارة التقارير" },
  { key: "beneficiaries.view", labelEn: "View beneficiaries", labelAr: "عرض المستفيدين" },
  { key: "beneficiaries.update", labelEn: "Update beneficiaries", labelAr: "تعديل المستفيدين" },
  { key: "volunteers.manage", labelEn: "Manage volunteers", labelAr: "إدارة المتطوعين" },
  { key: "content.create", labelEn: "Create content", labelAr: "إنشاء محتوى" },
  { key: "content.update", labelEn: "Update content", labelAr: "تعديل المحتوى" },
  { key: "content.publish", labelEn: "Publish content", labelAr: "نشر المحتوى" },
  { key: "content.approve", labelEn: "Approve content", labelAr: "اعتماد المحتوى" },
  { key: "media.manage", labelEn: "Manage media", labelAr: "إدارة الوسائط" },
  { key: "partners.manage", labelEn: "Manage partners", labelAr: "إدارة الشركاء" },
  { key: "inquiries.manage", labelEn: "Manage inquiries", labelAr: "إدارة الاستفسارات" },
  { key: "users.manage", labelEn: "Manage users", labelAr: "إدارة المستخدمين" },
  { key: "settings.manage", labelEn: "Manage settings", labelAr: "إدارة الإعدادات" },
  { key: "audit.view", labelEn: "View audit log", labelAr: "عرض سجل التدقيق" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ROLES = [
  { name: "SUPER_ADMIN", labelEn: "Super Administrator", labelAr: "مدير عام أعلى" },
  { name: "ADMIN", labelEn: "Administrator", labelAr: "مدير" },
  { name: "PROJECT_MANAGER", labelEn: "Project Manager", labelAr: "مدير مشاريع" },
  { name: "FINANCE_MANAGER", labelEn: "Finance Manager", labelAr: "مدير مالي" },
  { name: "MEDIA_MANAGER", labelEn: "Media Manager", labelAr: "مدير إعلامي" },
  { name: "CONTENT_EDITOR", labelEn: "Content Editor", labelAr: "محرّر محتوى" },
] as const;

export type RoleName = (typeof ROLES)[number]["name"];

const ALL = PERMISSIONS.map((p) => p.key) as PermissionKey[];

/** Default role → permission mapping. Super Admin gets everything by construction. */
export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, PermissionKey[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL.filter((k) => k !== "settings.manage"),
  PROJECT_MANAGER: [
    "projects.create", "projects.update", "projects.publish", "programs.manage",
    "beneficiaries.view", "beneficiaries.update", "reports.manage",
  ],
  FINANCE_MANAGER: ["donations.view", "donations.refund", "projects.verify_spend", "reports.manage", "audit.view"],
  MEDIA_MANAGER: ["media.manage", "content.create", "content.update", "partners.manage"],
  CONTENT_EDITOR: ["content.create", "content.update"],
};
