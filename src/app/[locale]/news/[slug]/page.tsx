import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate } from "@/lib/money";
import { Section } from "@/components/ui";
import { ArticleCard } from "@/components/cards";
import { getArticleBySlug, listPublishedArticles } from "@/modules/content/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const article = getArticleBySlug(params.slug);
  if (!article) return {};
  return {
    title: pick(article, "title", locale),
    description: pick(article, "excerpt", locale),
    openGraph: { images: article.image_url ? [article.image_url] : undefined },
  };
}

export default async function ArticlePage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const article = getArticleBySlug(params.slug);
  if (!article) notFound();
  const related = listPublishedArticles().filter((a) => a.id !== article.id && a.category === article.category).slice(0, 3);
  const paragraphs = pick(article, "body", locale).split(/\n\n+/).filter(Boolean);

  return (
    <>
      <article>
        <header className="border-b border-line bg-white">
          <div className="container-page max-w-3xl py-12 sm:py-16">
            <nav className="mb-6 text-xs text-ink-muted" aria-label="Breadcrumb">
              <Link href={`/${locale}/news`} className="hover:underline">
                {dict.news.title}
              </Link>
              <span className="mx-2">/</span>
              <span className="text-ink-soft">{article.category}</span>
            </nav>
            <p className="eyebrow mb-3">{article.category}</p>
            <h1 className="h1 text-3xl sm:text-4xl lg:text-5xl">{pick(article, "title", locale)}</h1>
            <p className="mt-5 text-sm text-ink-muted">
              {dict.news.published} {formatDate(article.published_at, locale)}
            </p>
          </div>
        </header>

        {article.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image_url}
            alt={pick(article, "title", locale)}
            className="mx-auto mt-8 h-auto w-full max-w-4xl rounded-xl2 object-cover"
          />
        )}

        <div className="container-page max-w-3xl py-12">
          <p className="lede mb-8 font-medium text-ink">{pick(article, "excerpt", locale)}</p>
          <div className="prose-body text-[16px] leading-8">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {article.tags && (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
              {article.tags.split(",").map((tag) => (
                <span key={tag} className="pill bg-line/60 text-ink-soft">
                  #{tag.trim()}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>

      {related.length > 0 && (
        <Section tone="white">
          <h2 className="h3 mb-8">{dict.common.readMore}</h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} locale={locale} dict={dict} />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
