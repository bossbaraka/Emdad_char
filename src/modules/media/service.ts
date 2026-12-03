import { db, cuid, nowIso } from "@/lib/db";

export interface MediaAssetRow {
  id: string; filename: string; url: string; mime: string;
  alt_text: string | null; size: number; project_id: string | null;
  article_id: string | null; created_at: string;
}

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif", "application/pdf"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function validateUpload(mime: string, size: number) {
  if (!(ALLOWED_MIME as readonly string[]).includes(mime)) {
    return { ok: false as const, message: `Unsupported file type: ${mime}` };
  }
  if (size <= 0 || size > MAX_UPLOAD_BYTES) {
    return { ok: false as const, message: "File must be between 1 byte and 5 MB" };
  }
  return { ok: true as const };
}

export function listMedia(query?: string): MediaAssetRow[] {
  if (query) {
    return db
      .prepare(`SELECT * FROM media_assets WHERE filename LIKE ? OR alt_text LIKE ? ORDER BY created_at DESC`)
      .all(`%${query}%`, `%${query}%`) as MediaAssetRow[];
  }
  return db.prepare(`SELECT * FROM media_assets ORDER BY created_at DESC`).all() as MediaAssetRow[];
}

export function createMedia(input: { filename: string; url: string; mime: string; altText?: string | null; size: number }) {
  const id = cuid("med_");
  db.prepare(
    `INSERT INTO media_assets (id, filename, url, mime, alt_text, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.filename, input.url, input.mime, input.altText ?? null, input.size, nowIso());
  return id;
}

export function deleteMedia(id: string) {
  return db.prepare(`DELETE FROM media_assets WHERE id = ?`).run(id).changes > 0;
}
