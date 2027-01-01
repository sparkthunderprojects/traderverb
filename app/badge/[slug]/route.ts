import { db } from "@/lib/supabase";

const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** A small badge a tradesperson can put on their own website. It shows their published review score and links nowhere by itself: the page around it does. */
export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const sb = await db();
  const { data: t } = sb ? await sb.from("trader_listings").select("id, business_name").eq("slug", slug).maybeSingle() : { data: null };
  if (!t) return new Response("Not found", { status: 404 });
  const { data: rev } = await sb!.from("reviews").select("rating").eq("trader_id", t.id).eq("status", "published");
  const n = rev?.length ?? 0;
  const avg = n ? rev!.reduce((a, r) => a + r.rating, 0) / n : 0;
  const right = n ? `<text x="250" y="31" text-anchor="end" font-size="20" font-weight="700" fill="#02204f">★ ${avg.toFixed(1)}</text><text x="250" y="48" text-anchor="end" font-size="11" fill="#475569">${n} review${n === 1 ? "" : "s"}</text>` : `<text x="250" y="45" text-anchor="end" font-size="11" fill="#475569">No reviews yet</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="64" viewBox="0 0 260 64" role="img" aria-label="${esc(t.business_name)} on Traderverb"><rect x=".5" y=".5" width="259" height="63" rx="3" fill="#fff" stroke="#cbd5e1"/><rect x="0" y="0" width="5" height="64" fill="#ff7000"/><text x="16" y="26" font-family="Arial,Helvetica,sans-serif" font-size="13" font-weight="700" fill="#02204f">${esc(cut(t.business_name, 17))}</text><text x="16" y="45" font-family="Arial,Helvetica,sans-serif" font-size="11" fill="#475569">Find us on Traderverb</text><g font-family="Arial,Helvetica,sans-serif">${right}</g></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" } });
}
