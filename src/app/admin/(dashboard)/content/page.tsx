import Link from "next/link";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, DataTable, StatusFor, StatusChip, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listAllArticles } from "@/modules/content/service";

export const dynamic = "force-dynamic";

/*
 * Editorial queue.
 *
 * Two independent checks are surfaced per article: publication state (the
 * workflow) and translation completeness (whether both languages are ready).
 * Publishing an article with one language missing is the most common way a
 * bilingual site ends up with untranslated pages.
 */
export default async function AdminContentPage() {
  const user = await requireUser();
  if (!can(user, "content.update") && !can(user, "content.create")) return <Denied />;

  const articles = await listAllArticles();
  const pending = articles.filter((a) => a.status === "PENDING");
  const incomplete = articles.filter((a) => !a.body_en || !a.body_ar);

  return (
    <AdminShell
      user={user}
      current="/admin/content"
      title="Content"
      subtitle={`${articles.length} articles · ${articles.filter((a) => a.status === "PUBLISHED").length} published · ${pending.length} awaiting approval`}
    >
      {(pending.length > 0 || incomplete.length > 0) && (
        <div className="mb-2 grid gap-2 lg:grid-cols-2">
          {pending.length > 0 && (
            <div className="border-s-2 border-ochre-600 bg-ochre-50 px-3 py-2.5">
              <p className="text-[11.5px] font-semibold text-ochre-700">
                {pending.length} article{pending.length === 1 ? "" : "s"} require approval before publication.
              </p>
              {!can(user, "content.approve") && (
                <p className="mt-0.5 text-[10.5px] text-ochre-700">
                  Your role can draft and update, but approval needs <span className="font-mono">content.approve</span>.
                </p>
              )}
            </div>
          )}
          {incomplete.length > 0 && (
            <div className="border-s-2 border-[#C9CCC3] bg-[#F6F7F4] px-3 py-2.5">
              <p className="text-[11.5px] font-semibold text-ink-soft">
                {incomplete.length} article{incomplete.length === 1 ? "" : "s"} with a missing language body.
              </p>
              <p className="mt-0.5 text-[10.5px] text-ink-muted">
                Both languages publish together; an incomplete pair renders a partly translated page.
              </p>
            </div>
          )}
        </div>
      )}

      <AdminCard>
        <DataTable
          isEmpty={articles.length === 0}
          empty="No articles yet. Draft the English text first, then add the Arabic translation."
          caption="Articles with workflow and translation state"
          headers={["Article", "Category", "Workflow", "Languages", "Updated", ""]}
        >
          {articles.map((article) => (
            <tr key={article.id} className="hover:bg-[#FAFBFA]">
              <td className="px-4 py-2.5">
                <p className="font-medium text-ink">{article.title_en}</p>
                <p className="text-[10.5px] text-ink-muted" dir="rtl">{article.title_ar}</p>
              </td>
              <td className="px-4 py-2.5 text-[11px] text-ink-muted">{article.category}</td>
              <td className="px-4 py-2.5"><StatusFor status={article.status} /></td>
              <td className="px-4 py-2.5">
                <StatusChip
                  status={article.body_en && article.body_ar ? "ok" : "failed"}
                  label={article.body_en && article.body_ar ? "EN + AR" : "Incomplete"}
                />
              </td>
              <td className="tabular px-4 py-2.5 text-[10.5px] text-ink-muted">{formatDate(article.updated_at, "en")}</td>
              <td className="px-4 py-2.5 text-end">
                {article.status === "PUBLISHED" ? (
                  <Link href={`/en/news/${article.slug}`} className="text-[11px] font-medium text-brand-700 hover:underline">
                    View
                  </Link>
                ) : (
                  <span className="text-[11px] text-ink-muted">Not public</span>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      </AdminCard>
    </AdminShell>
  );
}
