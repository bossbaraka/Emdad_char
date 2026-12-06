import type { Metadata } from "next";
import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState } from "@/components/ui";
import { ArticleCard } from "@/components/cards";
import {
  listPublishedArticles,
  listCategories,
} from "@/modules/content/service";
import { Reveal } from "@/components/motion";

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
  const categories = listCategories();
  const active = searchParams.category ?? "all";
  const articles = listPublishedArticles(active);

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.news}</p>
          <h1 className="h1">{dict.news.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.news.subtitle}</p>
        </div>
      </header>
      <Section>
        <div className="mb-10 flex flex-wrap items-center gap-2">
          <span className="me-1 text-xs font-semibold text-ink-muted">
            {dict.news.categories}:
          </span>
          <Link
            href={`/${locale}/news`}
            className={`pill ${active === "all" ? "bg-brand-600 text-white" : "bg-line/70 text-ink-soft hover:bg-line"}`}
          >
            {dict.news.all}
          </Link>
          {categories.map((category) => (
            <Link
              key={category}
              href={`/${locale}/news?category=${encodeURIComponent(category)}`}
              className={`pill ${active === category ? "bg-brand-600 text-white" : "bg-line/70 text-ink-soft hover:bg-line"}`}
            >
              {category}
            </Link>
          ))}
        </div>
        {articles.length === 0 ? (
          <EmptyState>{dict.common.noResults}</EmptyState>
        ) : (
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, i) => (
              <Reveal key={article.id} delay={Math.min(i, 6) * 70}>
                <ArticleCard article={article} locale={locale} dict={dict} />
              </Reveal>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
