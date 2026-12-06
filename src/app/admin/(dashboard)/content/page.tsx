import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, Denied } from "@/components/admin/shell";
import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/money";
import { listAllArticles } from "@/modules/content/service";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const user = await requireUser();
  if (!can(user, "content.update") && !can(user, "content.create")) return <Denied />;

  const articles = listAllArticles();
  const pending = articles.filter((a) => a.status === "PENDING");

  return (
    <AdminShell
      user={user}
      current="/admin/content"
      title="Content"
      subtitle={`${articles.length} articles · ${pending.length} awaiting approval`}
    >
      {pending.length > 0 && (
        <div className="mb-5 rounded-xl2 border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-xs font-semibold text-amber-900">{pending.length} article(s) require approval before publication.</p>
          {!can(user, "content.approve") && (
            <p className="mt-1 text-[11px] text-amber-800">
              Your role can draft and update content but cannot approve it (requires content.approve).
            </p>
          )}
        </div>
      )}

      <AdminCard>
        <DataTable
          isEmpty={articles.length === 0}
          empty="No articles yet."
          headers={["Title", "Category", "Status", "Language pair", "Updated", ""]}
        >
          {articles.map((article) => (
            <tr key={article.id} className="hover:bg-linen">
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{article.title_en}</p>
                <p className="text-[11px] text-ink-muted">{article.title_ar}</p>
              </td>
              <td className="px-4 py-3 text-ink-muted">{article.category}</td>
              <td className="px-4 py-3">
                <Pill tone={article.status === "PUBLISHED" ? "success" : article.status === "PENDING" ? "warning" : "neutral"}>
                  {article.status}
                </Pill>
              </td>
              <td className="px-4 py-3">
                <span className={`pill ${article.body_en && article.body_ar ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                  {article.body_en && article.body_ar ? "EN + AR" : "Incomplete"}
                </span>
              </td>
              <td className="px-4 py-3 text-[11px] text-ink-muted">{formatDate(article.updated_at, "en")}</td>
              <td className="px-4 py-3 text-end">
                {article.status === "PUBLISHED" ? (
                  <a href={`/en/news/${article.slug}`} className="text-[11px] font-semibold text-brand-700 hover:underline">View</a>
                ) : (
                  <span className="text-[11px] text-ink-muted">Draft</span>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
