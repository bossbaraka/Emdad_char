import Link from "next/link";
import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/types";
import { can } from "@/modules/identity/service";
import type { PermissionKey } from "@/modules/identity/permissions";
import { SignOutButton } from "./sign-out";

export const NAV: Array<{ href: string; labelEn: string; labelAr: string; permission?: PermissionKey }> = [
  { href: "/admin", labelEn: "Overview", labelAr: "نظرة عامة" },
  { href: "/admin/projects", labelEn: "Projects", labelAr: "المشاريع", permission: "projects.update" },
  { href: "/admin/programs", labelEn: "Programs", labelAr: "البرامج", permission: "programs.manage" },
  { href: "/admin/campaigns", labelEn: "Campaigns", labelAr: "الحملات", permission: "campaigns.manage" },
  { href: "/admin/donations", labelEn: "Donations", labelAr: "التبرعات", permission: "donations.view" },
  { href: "/admin/beneficiaries", labelEn: "Beneficiaries", labelAr: "المستفيدون", permission: "beneficiaries.view" },
  { href: "/admin/volunteers", labelEn: "Volunteers", labelAr: "المتطوعون", permission: "volunteers.manage" },
  { href: "/admin/content", labelEn: "Content", labelAr: "المحتوى", permission: "content.update" },
  { href: "/admin/media", labelEn: "Media library", labelAr: "مكتبة الوسائط", permission: "media.manage" },
  { href: "/admin/reports", labelEn: "Reports", labelAr: "التقارير", permission: "reports.manage" },
  { href: "/admin/partners", labelEn: "Partners", labelAr: "الشركاء", permission: "partners.manage" },
  { href: "/admin/inquiries", labelEn: "Inquiries", labelAr: "الاستفسارات", permission: "inquiries.manage" },
  { href: "/admin/users", labelEn: "Users & roles", labelAr: "المستخدمون والأدوار", permission: "users.manage" },
  { href: "/admin/audit", labelEn: "Audit log", labelAr: "سجل التدقيق", permission: "audit.view" },
];

export function AdminShell({
  user,
  current,
  title,
  subtitle,
  children,
  actions,
}: {
  user: SessionUser;
  current: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const visible = NAV.filter((item) => !item.permission || can(user, item.permission));

  return (
    <div className="min-h-screen bg-[#f6f4ef]">
      <div className="flex">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-line bg-white lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-700 text-sm font-bold text-white">إ</span>
            <div className="leading-tight">
              <p className="text-xs font-bold text-ink">Emdad Admin</p>
              <p className="text-[10px] text-ink-muted">لوحة الإدارة</p>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-3" aria-label="Administration">
            <ul className="space-y-0.5">
              {visible.map((item) => {
                const active = item.href === "/admin" ? current === "/admin" : current.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                        active ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-[#f6f4ef]",
                      )}
                    >
                      <span>{item.labelEn}</span>
                      <span className="text-[11px] text-ink-muted/70">{item.labelAr}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-line p-3">
            <Link href="/ar" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-muted hover:bg-[#f6f4ef]">
              ← View public site
            </Link>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/95 px-5 backdrop-blur sm:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-700 text-sm font-bold text-white">إ</span>
            </div>
            <div className="hidden min-w-0 items-center gap-3 lg:flex">
              <h1 className="truncate text-sm font-semibold text-ink">{title}</h1>
              {subtitle && <span className="truncate text-xs text-ink-muted">{subtitle}</span>}
            </div>
            <div className="flex items-center gap-3">
              <div className="text-end">
                <p className="text-xs font-semibold text-ink">{user.name}</p>
                <p className="text-[10px] text-ink-muted">{user.roleLabelEn}</p>
              </div>
              <SignOutButton />
            </div>
          </header>

          <div className="border-b border-line bg-white px-5 py-4 lg:hidden">
            <nav className="flex gap-1.5 overflow-x-auto pb-1">
              {visible.map((item) => {
                const active = item.href === "/admin" ? current === "/admin" : current.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium",
                      active ? "bg-brand-600 text-white" : "bg-[#f6f4ef] text-ink-soft",
                    )}
                  >
                    {item.labelEn}
                  </Link>
                );
              })}
            </nav>
          </div>

          <main className="px-5 py-7 sm:px-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
              </div>
              {actions}
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export function AdminCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-xl2 border border-line bg-white shadow-card", className)}>{children}</div>;
}

export function DataTable({
  headers,
  children,
  empty,
  isEmpty,
}: {
  headers: string[];
  children: React.ReactNode;
  empty: string;
  isEmpty: boolean;
}) {
  if (isEmpty) {
    return <div className="px-6 py-16 text-center text-sm text-ink-muted">{empty}</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-[13px]">
        <thead className="bg-[#f8f6f1] text-[11px] uppercase tracking-wide text-ink-muted">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className="whitespace-nowrap px-4 py-2.5 text-start font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Denied() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f6f4ef] px-6">
      <div className="max-w-sm text-center">
        <p className="font-display text-2xl text-ink">403</p>
        <p className="mt-2 text-sm text-ink-muted">
          You do not have permission to view this section. · لا تملك صلاحية عرض هذا القسم.
        </p>
        <Link href="/admin" className="btn-secondary mt-6 inline-flex">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
