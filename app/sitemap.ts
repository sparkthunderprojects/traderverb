import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { db } from "@/lib/supabase";
import { TRADES } from "@/lib/trades";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/trades", "/post-a-job", "/connect", "/connect/homeverb", "/connect/features", "/join", "/how-it-works", "/costs", "/plans", "/about", "/contact", "/privacy", "/terms", ...TRADES.map((t) => `/trades/${t.slug}`)];
  const sb = await db();
  const { data } = sb ? await sb.from("traders").select("slug").eq("status", "approved").limit(5000) : { data: null };
  return [...pages, ...(data ?? []).map((t) => `/traders/${t.slug}`)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
