import { requireUser } from "@/modules/identity/guard";
import { can, listRolesWithUsers, listAllPermissions } from "@/modules/identity/admin";
import { AdminShell, AdminCard, DataTable, StatusChip, Denied } from "@/components/admin/shell";

export const dynamic = "force-dynamic";

/*
 * Access control.
 *
 * Accounts, role grants and the permission catalogue are three separate views of
 * the same model, and they read in that order: who is here, what each role may
 * do, and what the individual permissions mean. Authorisation itself is enforced
 * server-side on every request; this page is inspection only.
 */
export default async function AdminUsersPage() {
  const user = await requireUser();
  if (!can(user, "users.manage")) return <Denied />;

  const roles = listRolesWithUsers();
  const permissions = listAllPermissions();
  const accounts = roles.flatMap((role) => role.users.map((u) => ({ ...u, role })));

  return (
    <AdminShell
      user={user}
      current="/admin/users"
      title="Users & roles"
      subtitle={`${accounts.length} accounts · ${roles.length} roles · ${permissions.length} permissions`}
    >
      <AdminCard title="Accounts" description="Every account and the role that grants its access">
        <DataTable
          isEmpty={accounts.length === 0}
          empty="No accounts. Create the first administrator from the command line."
          caption="User accounts"
          dense
          headers={["Name", "Email", "Role", "Arabic label", "State"]}
        >
          {accounts.map((account) => (
            <tr key={account.id} className="hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5 font-medium text-ink">
                {account.name}
                {account.id === user.id && <span className="ms-2 text-[10px] font-normal text-ink-muted">(you)</span>}
              </td>
              <td className="px-4 py-2.5 font-mono text-[10.5px] text-ink-muted" dir="ltr">{account.email}</td>
              <td className="px-4 py-2.5 text-[10.5px] text-ink-soft">{account.role.label_en}</td>
              <td className="px-4 py-2.5 text-[10.5px] text-ink-muted" dir="rtl">{account.role.label_ar}</td>
              <td className="px-4 py-2.5">
                <StatusChip status={account.active ? "ok" : "neutral"} label={account.active ? "Active" : "Disabled"} />
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>

      <div className="mt-2 grid gap-2 xl:grid-cols-[1fr_1.2fr]">
        <AdminCard title="Role grants" description="Permissions attached to each role">
          <ul className="divide-y divide-[#E8EAE5]">
            {roles.map((role) => (
              <li key={role.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[11.5px] font-semibold text-ink">{role.label_en}</p>
                  <span className="tabular text-[10px] text-ink-muted">
                    {role.permissions.length} permission{role.permissions.length === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-ink-muted" dir="rtl">{role.label_ar}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {role.permissions.slice(0, 10).map((key) => (
                    <span key={key} className="bg-[#F4F5F3] px-1.5 py-0.5 font-mono text-[9.5px] text-ink-soft">
                      {key}
                    </span>
                  ))}
                  {role.permissions.length > 10 && (
                    <span className="px-1.5 py-0.5 text-[9.5px] text-ink-muted">+{role.permissions.length - 10} more</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </AdminCard>

        <AdminCard title="Permission catalogue" description="Roles and permissions are data — adding one needs no schema change">
          <div className="grid gap-px bg-[#E8EAE5] sm:grid-cols-2">
            {permissions.map((permission) => (
              <div key={permission.key} className="bg-white px-3 py-2">
                <p className="font-mono text-[10px] text-brand-800">{permission.key}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">{permission.label_en}</p>
                <p className="text-[10px] text-ink-muted" dir="rtl">{permission.label_ar}</p>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
