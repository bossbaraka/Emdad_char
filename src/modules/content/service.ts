import { db, cuid, nowIso, slugify } from "@/lib/db";
import type { ArticleRow } from "@/lib/types";

export function listPublishedArticles(category?: string): ArticleRow[] {
  if (category && category !== "all") {
    return db
      .prepare(`SELECT * FROM articles WHERE status = 'PUBLISHED' AND category = ? ORDER BY published_at DESC`)
      .all(category) as ArticleRow[];
  }
  return db.prepare(`SELECT * FROM articles WHERE status = 'PUBLISHED' ORDER BY published_at DESC`).all() as ArticleRow[];
}

export function listAllArticles(): ArticleRow[] {
  return db.prepare(`SELECT * FROM articles ORDER BY updated_at DESC`).all() as ArticleRow[];
}

export function getArticleBySlug(slug: string, publishedOnly = true): ArticleRow | undefined {
  const sql = publishedOnly ? `SELECT * FROM articles WHERE slug = ? AND status = 'PUBLISHED'` : `SELECT * FROM articles WHERE slug = ?`;
  return db.prepare(sql).get(slug) as ArticleRow | undefined;
}

export function getArticleById(id: string): ArticleRow | undefined {
  return db.prepare(`SELECT * FROM articles WHERE id = ?`).get(id) as ArticleRow | undefined;
}

export function listCategories(): string[] {
  const rows = db
    .prepare(`SELECT DISTINCT category FROM articles WHERE status = 'PUBLISHED' ORDER BY category`)
    .all() as { category: string }[];
  return rows.map((r) => r.category);
}

export interface ArticleInput {
  title_en: string; title_ar: string; excerpt_en: string; excerpt_ar: string;
  body_en: string; body_ar: string; category: string; tags: string;
  image_url: string | null; status: string;
}

export function createArticle(input: ArticleInput, authorId?: string | null) {
  const id = cuid("art_");
  const slug = slugify(input.title_en) + "-" + id.slice(-4);
  db.prepare(
    `INSERT INTO articles (id, slug, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, category, tags,
      image_url, status, author_id, published_at, created_at, updated_at)
     VALUES (@id, @slug, @title_en, @title_ar, @excerpt_en, @excerpt_ar, @body_en, @body_ar, @category, @tags,
      @image_url, @status, @author_id, @published_at, @created_at, @updated_at)`,
  ).run({
    ...input,
    id,
    slug,
    author_id: authorId ?? null,
    published_at: input.status === "PUBLISHED" ? nowIso() : null,
    created_at: nowIso(),
    updated_at: nowIso(),
  });
  return id;
}

export function updateArticle(id: string, input: Partial<ArticleInput>) {
  const current = getArticleById(id);
  if (!current) return false;
  const merged = { ...current, ...input };
  const publishedAt =
    merged.status === "PUBLISHED" ? current.published_at ?? nowIso() : current.published_at;
  db.prepare(
    `UPDATE articles SET title_en=@title_en, title_ar=@title_ar, excerpt_en=@excerpt_en, excerpt_ar=@excerpt_ar,
      body_en=@body_en, body_ar=@body_ar, category=@category, tags=@tags, image_url=@image_url,
      status=@status, published_at=@published_at, updated_at=@updated_at WHERE id=@id`,
  ).run({ ...merged, published_at: publishedAt, updated_at: nowIso() });
  return true;
}

export function deleteArticle(id: string) {
  return db.prepare(`DELETE FROM articles WHERE id = ?`).run(id).changes > 0;
}

export function listPendingArticles() {
  return db.prepare(`SELECT * FROM articles WHERE status = 'PENDING' ORDER BY updated_at DESC`).all() as ArticleRow[];
}
