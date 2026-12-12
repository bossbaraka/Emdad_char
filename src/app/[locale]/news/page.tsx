import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDateShort } from "@/lib/money";
import { Container, PageHeader, Breadcrumb, EmptyState } from "@/components/ui";
import { ArticleEntry } from "@/components/cards";
import { listPublishedArticles, listCategories } from "@/modules/content/service";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.news.title, description: dict.news.subtitle };
}

/*
 * News archive.
 *
 * A newsroom page: the most recent update earns a lead position with its
 * photograph, and everything after it is a dated entry in a column. The
 * category rail is a text list, so the archive reads like an index rather than
 * a gallery.
 */
export default async function NewsPage({
  params: pendingParams,
  searchParams: pendingSearchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await pendingParams;
  const searchParams = await pendingSearchParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const categories = await listCategories();
  const active = searchParams.category ?? "all";
  const articles = await listPublishedArticles(active);
  const [lead, ...rest] = articles;

  return (
    <>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ href: `/${locale}`, label: dict.nav.home }, { label: dict.nav.news }]} />}
        kicker={ar ? "الأخبار والتحديثات" : "Newsroom"}
        title={dict.news.title}
        lede={dict.news.subtitle}
      />

      <section className="bg-white">
        <Container className="section-pad">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Category index. */}
            <aside className="lg:col-span-3">
              <div className="lg:sticky lg:top-24">
                <h2 className="rule-label">
                  <span>{dict.news.categories}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-rule" />
                </h2>
                <ul className="mt-2 space-y-0.5">
                  <li>
                    <CategoryLink href={`/${locale}/news`} active={active === "all"}>
                      {dict.news.all}
                    </CategoryLink>
                  </li>
                  {categories.map((category) => (
                    <li key={category}>
                      <CategoryLink
                        href={`/${locale}/news?category=${encodeURIComponent(category)}`}
                        active={active === category}
                      >
                        {category}
                      </CategoryLink>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            <div className="lg:col-span-9">
              {articles.length === 0 ? (
                <EmptyState title={ar ? "لا تحديثات منشورة" : "No updates published"}>
                  {dict.common.noResults}
                </EmptyState>
              ) : (
                <>
                  {/* Lead update: photography, generous heading, no card. */}
                  {lead && (
                    <article className="border-b border-rule pb-10">
                      <div className="grid gap-6 sm:grid-cols-12 sm:gap-10">
                        <div className="sm:col-span-7">
                          <p className="flex flex-wrap items-center gap-2 text-micro text-ink-muted">
                            <span className="font-semibold text-brand-600">{lead.category}</span>
                            <span aria-hidden="true" className="text-rule">·</span>
                            <time dateTime={lead.published_at ?? undefined}>{formatDateShort(lead.published_at, locale)}</time>
                          </p>
                          <h2 className="h2 mt-3 text-[1.6rem] sm:text-[2rem]">
                            <Link href={`/${locale}/news/${lead.slug}`} className="hover:text-brand-700">
                              {pick(lead, "title", locale)}
                            </Link>
                          </h2>
                          <p className="mt-3 text-lede text-ink-soft">{pick(lead, "excerpt", locale)}</p>
                          <Link href={`/${locale}/news/${lead.slug}`} className="link-arrow mt-5">
                            {dict.common.readMore}
                          </Link>
                        </div>
                        {lead.image_url && (
                          <Link href={`/${locale}/news/${lead.slug}`} className="sm:col-span-5" tabIndex={-1} aria-hidden="true">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={lead.image_url}
                              alt=""
                              className="photo aspect-[4/3] w-full object-cover"
                              loading="eager"
                            />
                          </Link>
                        )}
                      </div>
                    </article>
                  )}

                  <div className="mt-2">
                    {rest.map((article) => (
                      <ArticleEntry key={article.id} article={article} locale={locale} dict={dict} withImage={Boolean(article.image_url)} />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

function CategoryLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "block border-s-2 py-1.5 pe-3 text-small transition-colors",
        active
          ? "border-brand-600 ps-3 font-semibold text-brand-800"
          : "border-transparent ps-3 text-ink-soft hover:border-rule hover:text-brand-700",
      )}
    >
      {children}
    </Link>
  );
}
