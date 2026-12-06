import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listMedia, ALLOWED_MIME, MAX_UPLOAD_BYTES } from "@/modules/media/service";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage({ searchParams: pendingSearchParams }: { searchParams: Promise<{ q?: string }> }) {
  const searchParams = await pendingSearchParams;
  const user = await requireUser();
  if (!can(user, "media.manage")) return <Denied />;
  const assets = listMedia(searchParams.q);

  return (
    <AdminShell
      user={user}
      current="/admin/media"
      title="Media library"
      subtitle={`${assets.length} assets`}
      actions={
        <form className="flex gap-2" action="/admin/media">
          <input name="q" defaultValue={searchParams.q} placeholder="Search files…" className="field h-9 w-48 text-xs" />
          <button type="submit" className="btn-secondary btn-sm">Search</button>
        </form>
      }
    >
      <div className="mb-5 rounded-xl2 border border-line bg-white px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
        Uploads are validated server-side: allowed types ({ALLOWED_MIME.join(", ")}) and a maximum size of{" "}
        {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB. Files are stored outside the public document root and served
        through an authenticated handler.
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {assets.map((asset) => (
          <li key={asset.id} className="overflow-hidden rounded-xl2 border border-line bg-white shadow-card">
            <div className="aspect-[4/3] overflow-hidden bg-linen">
              {asset.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={asset.url} alt={asset.alt_text ?? asset.filename} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <div className="grid h-full place-items-center text-xs font-semibold text-ink-muted">PDF</div>
              )}
            </div>
            <div className="p-3">
              <p className="truncate text-[12px] font-medium text-ink">{asset.filename}</p>
              <p className="truncate text-[11px] text-ink-muted">{asset.alt_text ?? "No alt text"}</p>
              <p className="mt-1 text-[10px] text-ink-muted">
                {Math.round(asset.size / 1024)} KB · {formatDate(asset.created_at, "en")}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {assets.length === 0 && (
        <div className="rounded-xl2 border border-line bg-white px-6 py-16 text-center text-sm text-ink-muted">
          No media assets found.
        </div>
      )}
    </AdminShell>
  );
}
