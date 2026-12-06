import { requireUser } from "@/modules/identity/guard";
import { can, listRolesWithUsers, listAllPermissions } from "@/modules/identity/admin";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await requireUser();
  if (!can(user, "users.manage")) return <Denied />;

  const roles = listRolesWithUsers();
  const permissions = listAllPermissions();

  return (
    <AdminShell user={user} current="/admin/users" title="Users & roles" subtitle="Role-based access control">
      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <AdminCard>
          <div className="border-b border-line px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">Accounts</h3>
          </div>
          <DataTable
            isEmpty={roles.every((r) => r.users.length === 0)}
            empty="No users."
            headers={["Name", "Email", "Role", "Active"]}
          >
            {roles.flatMap((role) =>
              role.users.map((u) => (
                <tr key={u.id} className="hover:bg-linen">
                  <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                  <td className="px-4 py-3 text-[11px] text-ink-muted" dir="ltr">{u.email}</td>
                  <td className="px-4 py-3"><Pill tone="brand">{role.label_en}</Pill></td>
                  <td className="px-4 py-3">
                    <span className={`pill ${u.active ? "bg-emerald-100 text-emerald-800" : "bg-line/70 text-ink-soft"}`}>
                      {u.active ? "Active" : "Disabled"}
                    </span>
                  </td>
                </tr>
              )),
            )}
          </DataTable>
        </AdminCard>

        <AdminCard>
          <div className="border-b border-line px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">Role permissions</h3>
            <p className="text-[11px] text-ink-muted">Granted server-side on every request; never trusted from the client.</p>
          </div>
          <ul className="divide-y divide-line">
            {roles.map((role) => (
              <li key={role.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-ink">{role.label_en}</p>
                  <span className="text-[11px] text-ink-muted">{role.permissions.length} permissions</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {role.permissions.slice(0, 8).map((key) => (
                    <span key={key} className="rounded bg-linen px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                      {key}
                    </span>
                  ))}
                  {role.permissions.length > 8 && (
                    <span className="rounded bg-linen px-1.5 py-0.5 text-[10px] text-ink-muted">
                      +{role.permissions.length - 8}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>

      <div className="mt-5">
        <AdminCard>
          <div className="border-b border-line px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">Permission catalogue</h3>
            <p className="text-[11px] text-ink-muted">
              {permissions.length} granular permissions. New roles and permissions are data, not schema changes.
            </p>
          </div>
          <div className="grid gap-2 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {permissions.map((p) => (
              <div key={p.key} className="rounded-lg border border-line px-3 py-2">
                <p className="font-mono text-[11px] text-brand-800">{p.key}</p>
                <p className="text-[11px] text-ink-muted">{p.label_en} · {p.label_ar}</p>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
