import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, AdminCard, StatusChip, Denied } from "@/components/admin/shell";
import { formatDate } from "@/lib/money";
import { listMedia, ALLOWED_MIME, MAX_UPLOAD_BYTES } from "@/modules/media/service";

export const dynamic = "force-dynamic";

/*
 * Media library.
 *
 * Presented as a list of files with their rights metadata, not as a gallery. The
 * two facts that matter for a humanitarian archive are whether an asset has alt
 * text and whether it is cleared for publication; both are columns.
 */
export default async function AdminMediaPage({
  searchParams: pendingSearchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const searchParams = await pendingSearchParams;
  const user = await requireUser();
  if (!can(user, "media.manage")) return <Denied />;
  const assets = listMedia(searchParams.q);
  const missingAlt = assets.filter((asset) => !asset.alt_text).length;

  return (
    <AdminShell
      user={user}
      current="/admin/media"
      title="Media library"
      subtitle={`${assets.length} assets${searchParams.q ? ` matching “${searchParams.q}”` : ""} · ${missingAlt} without alt text`}
      actions={
        <form className="flex items-center gap-1.5" action="/admin/media" role="search">
          <label htmlFor="media-q" className="sr-only">Search media by filename or alt text</label>
          <input
            id="media-q"
            name="q"
            defaultValue={searchParams.q}
            placeholder="Search files…"
            className="h-8 w-44 border border-[#DDE0DA] bg-white px-2.5 text-[11.5px] text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
          />
          <button type="submit" className="h-8 border border-[#DDE0DA] bg-white px-2.5 text-[11px] font-medium text-ink-soft hover:border-brand-400 hover:text-brand-700">
            Search
          </button>
          {searchParams.q && (
            <a href="/admin/media" className="text-[11px] text-ink-muted hover:text-brand-700 hover:underline">Clear</a>
          )}
        </form>
      }
    >
      <p className="mb-2 border-s-2 border-[#C9CCC3] bg-[#F7F8F6] px-3 py-2 text-[10.5px] leading-relaxed text-ink-muted">
        Uploads are validated server-side — {ALLOWED_MIME.join(", ")}, maximum{" "}
        {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB. Files are stored outside the public document root and served
        through an authenticated handler.
      </p>

      <AdminCard
        title="Assets"
        description="Alt text is required before an image can be placed on a public page"
      >
        {assets.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <p className="text-[12.5px] text-ink">
              {searchParams.q ? `No assets match “${searchParams.q}”.` : "No media assets yet."}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-ink-muted">
              Upload a photograph only once its rights and consent position are recorded. The public credits page is
              generated from this metadata.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-[12px]">
              <caption className="sr-only">Media assets with rights metadata</caption>
              <thead>
                <tr className="bg-[#F8F9F7]">
                  {["Preview", "File", "Type", "Size", "Alt text", "Added"].map((header) => (
                    <th key={header} scope="col" className="border-b border-[#DDE0DA] px-4 py-1.5 text-start text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAE5]">
                {assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-[#FAFBFA]">
                    <td className="px-4 py-2">
                      <div className="grid h-10 w-14 place-items-center overflow-hidden bg-[#F4F5F3]">
                        {asset.mime.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={asset.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <span className="font-mono text-[9px] font-semibold text-ink-muted">PDF</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <a href={asset.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:text-brand-700 hover:underline">
                        {asset.filename}
                      </a>
                    </td>
                    <td className="px-4 py-2 font-mono text-[10px] text-ink-muted">{asset.mime}</td>
                    <td className="tabular px-4 py-2 text-[10.5px] text-ink-muted">{Math.round(asset.size / 1024)} KB</td>
                    <td className="max-w-[22rem] px-4 py-2 text-[10.5px]">
                      {asset.alt_text ? (
                        <span className="text-ink-soft">{asset.alt_text}</span>
                      ) : (
                        <StatusChip status="failed" label="Missing" />
                      )}
                    </td>
                    <td className="tabular px-4 py-2 text-[10.5px] text-ink-muted">{formatDate(asset.created_at, "en")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </AdminShell>
  );
}
