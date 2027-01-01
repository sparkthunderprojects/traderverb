import type { SupabaseClient } from "@supabase/supabase-js";

export const GALLERY = "traderverb-gallery";
export const JOBS = "traderverb-jobs";
export const GALLERY_MAX = 12;
export const JOB_MAX = 3;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = SupabaseClient<any, any, any>;

export function photoFiles(f: FormData, max: number) {
  return f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0 && x.size <= 3_000_000 && x.type === "image/jpeg").slice(0, max);
}

export async function galleryOf(sb: Client, traderId: string) {
  const { data } = await sb.storage.from(GALLERY).list(traderId, { limit: GALLERY_MAX, sortBy: { column: "created_at", order: "asc" } });
  return (data ?? []).map((o) => {
    const path = `${traderId}/${o.name}`;
    return { path, url: sb.storage.from(GALLERY).getPublicUrl(path).data.publicUrl };
  });
}

/** Short-lived links to job photos, keyed by job id. Storage rules decide who gets them. */
export async function jobPhotos(sb: Client, ids: string[]) {
  const out: Record<string, string[]> = {};
  await Promise.all(ids.map(async (id) => {
    const { data } = await sb.storage.from(JOBS).list(id, { limit: JOB_MAX });
    if (!data?.length) return;
    const signed = await sb.storage.from(JOBS).createSignedUrls(data.map((o) => `${id}/${o.name}`), 3600);
    out[id] = (signed.data ?? []).flatMap((s) => (s.signedUrl ? [s.signedUrl] : []));
  }));
  return out;
}

export type Photo = { path: string; url: string; album: string; cover: boolean };

/** Gallery photos with their album name and cover choice. */
export async function albumsOf(sb: Client, traderId: string): Promise<Photo[]> {
  const [photos, { data }] = await Promise.all([galleryOf(sb, traderId), sb.from("photo_meta").select("path, album, is_cover").eq("trader_id", traderId)]);
  const meta = new Map((data ?? []).map((m) => [m.path, m]));
  return photos.map((p) => ({ ...p, album: meta.get(p.path)?.album ?? "", cover: Boolean(meta.get(p.path)?.is_cover) }));
}
