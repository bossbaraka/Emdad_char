import Link from "next/link";
import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/types";
import { can } from "@/modules/identity/service";
import type { PermissionKey } from "@/modules/identity/permissions";
import { SignOutButton } from "./sign-out";
import { LogoMark } from "@/components/logo";

/*
 * Administration shell.
 *
 * This is a separate design system from the public site, and deliberately so.
 * It is an operations tool: density over air, monospace references, tabular
 * money, status that is legible at a glance, and navigation grouped by the
 * function a staff member is performing rather than by the order pages were
 * built.
 *
 * Public-site tokens are still used for colour and type so the two surfaces
 * read as one organisation, but the geometry is different: a dark rail, a
 * compact top bar, and 1px-bordered record tables with no elevation at all.
 */

export const NAV: Array<{
  href: string;
  label: string;
  labelAr: string;
  permission?: PermissionKey;
  group: "operations" | "finance" | "communications" | "administration";
}> = [
  { href: "/admin", label: "Overview", labelAr: "نظرة عامة", group: "operations" },
  { href: "/admin/projects", label: "Projects", labelAr: "المشاريع", permission: "projects.update", group: "operations" },
  { href: "/admin/programs", label: "Programs", labelAr: "البرامج", permission: "programs.manage", group: "operations" },
  { href: "/admin/campaigns", label: "Campaigns", labelAr: "الحملات", permission: "campaigns.manage", group: "operations" },
  { href: "/admin/beneficiaries", label: "Beneficiaries", labelAr: "المستفيدون", permission: "beneficiaries.view", group: "operations" },
  { href: "/admin/donations", label: "Donations", labelAr: "التبرعات", permission: "donations.view", group: "finance" },
  { href: "/admin/reports", label: "Reports", labelAr: "التقارير", permission: "reports.manage", group: "finance" },
  { href: "/admin/content", label: "Content", labelAr: "المحتوى", permission: "content.update", group: "communications" },
  { href: "/admin/media", label: "Media library", labelAr: "مكتبة الوسائط", permission: "media.manage", group: "communications" },
  { href: "/admin/partners", label: "Partners", labelAr: "الشركاء", permission: "partners.manage", group: "communications" },
  { href: "/admin/inquiries", label: "Inquiries", labelAr: "الاستفسارات", permission: "inquiries.manage", group: "communications" },
  { href: "/admin/volunteers", label: "Volunteers", labelAr: "المتطوعون", permission: "volunteers.manage", group: "communications" },
  { href: "/admin/users", label: "Users & roles", labelAr: "المستخدمون والأدوار", permission: "users.manage", group: "administration" },
  { href: "/admin/audit", label: "Audit log", labelAr: "سجل التدقيق", permission: "audit.view", group: "administration" },
];

const groupLabels = {
  operations: "Operations",
  finance: "Finance & compliance",
  communications: "Communications",
  administration: "Administration",
} as const;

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
  const groups = Object.keys(groupLabels) as Array<keyof typeof groupLabels>;

  return (
    <div className="min-h-screen bg-[#F4F5F3] text-ink">
      <div className="flex">
        {/* Rail */}
        <aside className="sticky top-0 hidden h-screen w-[15.5rem] shrink-0 flex-col border-e border-brand-900 bg-brand-800 lg:flex">
          <div className="flex h-14 items-center gap-2.5 border-b border-white/10 px-4">
            <LogoMark size="sm" tone="white" />
            <div className="leading-tight">
              <p className="text-[11px] font-semibold tracking-wide text-white">EMDAD</p>
              <p className="text-[10px] text-brand-100/55">Administration</p>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Administration">
            {groups.map((group) => {
              const items = visible.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-4">
                  <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-100/40">
                    {groupLabels[group]}
                  </p>
                  <ul className="space-y-px">
                    {items.map((item) => {
                      const active = item.href === "/admin" ? current === "/admin" : current.startsWith(item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex items-center justify-between rounded-sm px-2.5 py-[7px] text-[12.5px] transition-colors",
                              active
                                ? "bg-white/12 font-medium text-white"
                                : "text-brand-100/75 hover:bg-white/[0.07] hover:text-white",
                            )}
                          >
                            <span>{item.label}</span>
                            {active && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-sky-200" />}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>

          <div className="border-t border-white/10 px-2 py-2">
            <Link
              href="/ar"
              className="flex items-center gap-2 rounded-sm px-2.5 py-2 text-[11px] text-brand-100/60 hover:bg-white/[0.07] hover:text-white"
            >
              <span aria-hidden="true">↗</span> View public site
            </Link>
          </div>
        </aside>

        {/* Work area */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#DDE0DA] bg-white px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="lg:hidden"><LogoMark size="sm" /></span>
              <span className="hidden truncate text-[12.5px] font-medium text-ink lg:block">{title}</span>
              <span className="hidden text-[11px] text-ink-muted lg:block" aria-hidden="true">/</span>
              <span className="hidden truncate text-[11px] text-ink-muted lg:block">Administration</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-end sm:block">
                <p className="text-[12px] font-medium leading-tight text-ink">{user.name}</p>
                <p className="text-[10px] leading-tight text-ink-muted">{user.roleLabelEn}</p>
              </div>
              <span className="h-7 w-px bg-[#DDE0DA]" aria-hidden="true" />
              <SignOutButton />
            </div>
          </header>

          {/* Mobile navigation */}
          <div className="border-b border-[#DDE0DA] bg-white px-4 py-2 lg:hidden">
            <nav aria-label="Administration" className="flex gap-1 overflow-x-auto pb-1">
              {visible.map((item) => {
                const active = item.href === "/admin" ? current === "/admin" : current.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "whitespace-nowrap rounded-sm px-2.5 py-1.5 text-[11px] font-medium",
                      active ? "bg-brand-800 text-white" : "bg-[#F4F5F3] text-ink-soft",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <main className="px-4 py-5 sm:px-6 sm:py-6">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-[1.15rem] font-semibold tracking-tight text-ink">{title}</h1>
                {subtitle && <p className="mt-0.5 text-[12px] text-ink-muted">{subtitle}</p>}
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

/** A bordered record panel — no radius, no shadow. */
export function AdminCard({
  children,
  className,
  title,
  action,
  description,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
  description?: string;
}) {
  return (
    <section className={cn("border border-[#DDE0DA] bg-white", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-[#DDE0DA] px-4 py-2.5">
          <div>
            {title && <h2 className="text-[12px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[11px] text-ink-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Record table.
 *
 * Every column gets an explicit scope, the header stays visually separated from
 * the body, and rows are separated by hairlines rather than zebra striping,
 * which reads as data rather than as a spreadsheet theme.
 */
export function DataTable({
  headers,
  children,
  empty,
  isEmpty,
  caption,
  dense = false,
}: {
  headers: string[];
  children: React.ReactNode;
  empty: string;
  isEmpty: boolean;
  caption?: string;
  dense?: boolean;
}) {
  if (isEmpty) {
    return (
      <div className="px-4 py-14 text-center">
        <p className="text-[12.5px] text-ink-muted">{empty}</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-[12.5px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="bg-[#F8F9F7]">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className={cn(
                  "whitespace-nowrap border-b border-[#DDE0DA] px-4 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted",
                  dense ? "py-1.5" : "py-2",
                )}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E8EAE5]">{children}</tbody>
      </table>
    </div>
  );
}

/** Metric tile for the overview: label, figure, and its basis. */
export function Metric({
  label,
  value,
  basis,
  href,
  tone = "default",
}: {
  label: string;
  value: string;
  basis?: string;
  href?: string;
  tone?: "default" | "alert";
}) {
  const body = (
    <>
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{label}</p>
      <p
        className={cn(
          "mt-1.5 tabular text-[1.35rem] font-semibold leading-none tracking-tight",
          tone === "alert" ? "text-ochre-700" : "text-ink",
        )}
      >
        {value}
      </p>
      {basis && <p className="mt-1.5 text-[10.5px] leading-snug text-ink-muted">{basis}</p>}
    </>
  );
  const cls = "block border border-[#DDE0DA] bg-white px-4 py-3.5 transition-colors hover:border-brand-300";
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Status chip for record tables — a word plus a colour, never colour alone. */
export function StatusChip({
  status,
  label,
}: {
  status: "ok" | "pending" | "failed" | "neutral" | "info";
  label: string;
}) {
  const tones = {
    ok: "bg-brand-50 text-brand-700 ring-brand-100",
    pending: "bg-ochre-50 text-ochre-700 ring-ochre-100",
    failed: "bg-rose-50 text-rose-800 ring-rose-100",
    neutral: "bg-[#F1F2EF] text-ink-soft ring-[#E1E3DD]",
    info: "bg-sky-50 text-brand-700 ring-sky-100",
  } as const;
  return (
    <span className={cn("inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset", tones[status])}>
      {label}
    </span>
  );
}

export function Denied() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F4F5F3] px-6">
      <div className="max-w-sm text-center">
        <p className="tabular font-display text-3xl text-ink">403</p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-ink-muted">
          You do not have permission to view this section.
          <br />
          لا تملك صلاحية عرض هذا القسم.
        </p>
        <Link href="/admin" className="btn-secondary mt-6 inline-flex">
          Back to overview
        </Link>
      </div>
    </div>
  );
}

/**
 * Record status for the shared lifecycle vocabulary.
 *
 * Status chips pair a word with a tone so the state survives greyscale printing
 * and colour-blind viewing. Unknown values fall back to neutral rather than
 * guessing an emphasis.
 */
const STATUS_TONE: Record<string, { tone: "ok" | "pending" | "failed" | "neutral" | "info"; label?: string }> = {
  ACTIVE: { tone: "ok" },
  PUBLISHED: { tone: "ok" },
  SUCCEEDED: { tone: "ok" },
  APPROVED: { tone: "ok" },
  VERIFIED: { tone: "ok" },
  COMPLETED: { tone: "info" },
  PLANNED: { tone: "info" },
  PENDING: { tone: "pending" },
  ON_HOLD: { tone: "pending" },
  QUEUED: { tone: "pending" },
  DRAFT: { tone: "neutral" },
  ARCHIVED: { tone: "neutral" },
  INACTIVE: { tone: "neutral" },
  FAILED: { tone: "failed" },
  REFUNDED: { tone: "info" },
  REJECTED: { tone: "failed" },
};

export function StatusFor({ status }: { status: string }) {
  const entry = STATUS_TONE[status] ?? { tone: "neutral" as const };
  return <StatusChip status={entry.tone} label={entry.label ?? status.replace(/_/g, " ")} />;
}
