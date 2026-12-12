import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { formatDate } from "@/lib/money";
import { Container, Breadcrumb } from "@/components/ui";
import { ArticleEntry } from "@/components/cards";
import { getArticleBySlug, listPublishedArticles } from "@/modules/content/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const article = await getArticleBySlug(params.slug);
  if (!article) return {};
  return {
    title: pick(article, "title", locale),
    description: pick(article, "excerpt", locale),
    openGraph: { images: article.image_url ? [article.image_url] : undefined },
  };
}

/*
 * Article page.
 *
 * A single measure, a real byline block, and no decorative sidebar. The reading
 * column is capped at ~68 characters; the only marginalia is the publication
 * metadata, set above the body where it belongs.
 */
export default async function ArticlePage({ params: pendingParams }: { params: Promise<{ locale: string; slug: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";
  const article = await getArticleBySlug(params.slug);
  if (!article) notFound();

  const related = (await listPublishedArticles())
    .filter((a) => a.id !== article.id && a.category === article.category)
    .slice(0, 3);
  const paragraphs = pick(article, "body", locale).split(/\n\n+/).filter(Boolean);
  const words = paragraphs.join(" ").split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 220));

  return (
    <>
      <article>
        <header className="border-b border-rule bg-white">
          <Container width="narrow" className="pb-8 pt-8 sm:pb-10">
            <Breadcrumb
              items={[
                { href: `/${locale}`, label: dict.nav.home },
                { href: `/${locale}/news`, label: dict.news.title },
                { label: article.category },
              ]}
            />
            <p className="mt-8 text-kicker font-semibold uppercase text-brand-600">{article.category}</p>
            <h1 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.15] tracking-tight text-ink sm:text-[2.4rem]">
              {pick(article, "title", locale)}
            </h1>
            <p className="mt-4 text-lede text-ink-soft">{pick(article, "excerpt", locale)}</p>

            <dl className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-rule pt-4 text-micro text-ink-muted">
              <div className="flex items-center gap-1.5">
                <dt>{ar ? "نُشر في" : "Published"}</dt>
                <dd className="tabular text-ink-soft">{formatDate(article.published_at, locale)}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt>{ar ? "مدة القراءة" : "Reading time"}</dt>
                <dd className="tabular text-ink-soft">
                  {minutes} {dict.news.minRead}
                </dd>
              </div>
            </dl>
          </Container>
        </header>

        {article.image_url && (
          <figure className="border-b border-rule bg-sand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.image_url}
              alt={
                ar
                  ? "صورة موثّقة المصدر تُوضّح سياق العمل الميداني في غزة."
                  : "A credited documentary photograph illustrating the field context in Gaza."
              }
              className="photo mx-auto max-h-[460px] w-full max-w-wide object-cover"
            />
            <Container width="narrow">
              <figcaption className="py-2 text-[11px] text-ink-muted">
                {ar ? "صورة توضيحية موثّقة المصدر — " : "Illustrative credited photograph — "}
                <Link href={`/${locale}/image-credits`} className="link-quiet">
                  {ar ? "المصادر والترخيص" : "source and licence"}
                </Link>
              </figcaption>
            </Container>
          </figure>
        )}

        <Container width="narrow" className="py-12">
          <div className="prose-body text-[1rem] leading-[1.85]">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {article.tags && (
            <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-rule pt-5 text-micro text-ink-muted">
              <span className="font-semibold uppercase tracking-wide">{ar ? "وسوم" : "Tags"}</span>
              {article.tags.split(",").map((tag) => (
                <span key={tag} className="text-ink-soft">
                  {tag.trim()}
                </span>
              ))}
            </div>
          )}

          {article.published_at && new Date(article.published_at).getTime() > Date.now() - 1000 * 60 * 60 * 24 * 120 && (
            <p className="mt-8 border border-rule bg-paper px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
              {ar
                ? "هذا تحديث ميداني منشور في تاريخه أعلاه؛ وقد تتغيّر الأرقام المذكورة بعده. راجع صفحة الأثر للأرقام الحالية الموثّقة."
                : "This is a field update published on the date above; the figures it cites may since have changed. The impact page carries the current verified totals."}
            </p>
          )}
        </Container>
      </article>

      {related.length > 0 && (
        <section className="border-t border-rule bg-white">
          <Container className="section-pad">
            <div className="rule-label">
              <span>{ar ? "المزيد من هذا القسم" : "More in this section"}</span>
              <span aria-hidden="true" className="h-px flex-1 bg-rule" />
            </div>
            <div className="mt-2">
              {related.map((item) => (
                <ArticleEntry key={item.id} article={item} locale={locale} dict={dict} withImage={false} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
