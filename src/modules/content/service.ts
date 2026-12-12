import { cuid, nowIso, slugify } from "@/lib/db";
import { many, one, run } from "@/lib/data-access";
import type { ArticleRow } from "@/lib/types";

export async function listPublishedArticles(category?: string): Promise<ArticleRow[]> {
  if (category && category !== "all") {
    return await many(`SELECT * FROM articles WHERE status = 'PUBLISHED' AND category = ? ORDER BY published_at DESC`, [category]) as unknown as ArticleRow[];
  }
  return await many(`SELECT * FROM articles WHERE status = 'PUBLISHED' ORDER BY published_at DESC`) as unknown as ArticleRow[];
}

export async function listAllArticles(): Promise<ArticleRow[]> {
  return await many(`SELECT * FROM articles ORDER BY updated_at DESC`) as unknown as ArticleRow[];
}

export async function getArticleBySlug(slug: string, publishedOnly = true): Promise<ArticleRow | undefined> {
  const sql = publishedOnly ? `SELECT * FROM articles WHERE slug = ? AND status = 'PUBLISHED'` : `SELECT * FROM articles WHERE slug = ?`;
  return await one(sql, [slug]) as unknown as ArticleRow | undefined;
}

export async function getArticleById(id: string): Promise<ArticleRow | undefined> {
  return await one(`SELECT * FROM articles WHERE id = ?`, [id]) as unknown as ArticleRow | undefined;
}

export async function listCategories(): Promise<string[]> {
  const rows = await many(`SELECT DISTINCT category FROM articles WHERE status = 'PUBLISHED' ORDER BY category`) as unknown as { category: string }[];
  return rows.map((r) => r.category);
}

export interface ArticleInput {
  title_en: string; title_ar: string; excerpt_en: string; excerpt_ar: string;
  body_en: string; body_ar: string; category: string; tags: string;
  image_url: string | null; status: string;
}

export async function createArticle(input: ArticleInput, authorId?: string | null): Promise<string> {
  const id = cuid("art_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  const now = nowIso();
  await run(
    `INSERT INTO articles (id, slug, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, category, tags,
      image_url, status, author_id, published_at, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @excerpt_en, @excerpt_ar, @body_en, @body_ar, @category, @tags,
      @image_url, @status, @author_id, @published_at, @created_at, @updated_at)`,
    { ...input, id, slug, author_id: authorId ?? null, published_at: input.status === "PUBLISHED" ? now : null, created_at: now, updated_at: now },
  );
  return id;
}

export async function updateArticle(id: string, input: Partial<ArticleInput>): Promise<boolean> {
  const current = await getArticleById(id);
  if (!current) return false;
  const merged = { ...current, ...input };
  const publishedAt = merged.status === "PUBLISHED" ? current.published_at ?? nowIso() : current.published_at;
  await run(
    `UPDATE articles SET title_en=@title_en, title_ar=@title_ar, excerpt_en=@excerpt_en, excerpt_ar=@excerpt_ar,
      body_en=@body_en, body_ar=@body_ar, category=@category, tags=@tags, image_url=@image_url,
      status=@status, published_at=@published_at, updated_at=@updated_at WHERE id=@id`,
    { ...merged, published_at: publishedAt, updated_at: nowIso() },
  );
  return true;
}

export async function deleteArticle(id: string): Promise<boolean> {
  return (await run(`DELETE FROM articles WHERE id = ?`, [id])).changes > 0;
}

export async function listPendingArticles(): Promise<ArticleRow[]> {
  return await many(`SELECT * FROM articles WHERE status = 'PENDING' ORDER BY updated_at DESC`) as unknown as ArticleRow[];
}
