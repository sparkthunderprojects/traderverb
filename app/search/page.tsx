import type { Metadata } from "next";
import Link from "next/link";
import { TraderCard } from "@/components/Cards";
import { SearchBar } from "@/components/SearchBar";
import { db } from "@/lib/supabase";
import { findTrade, relatedSlugs } from "@/lib/trades";
import type { Trader } from "@/lib/types";
import { areaOf, outcode } from "@/lib/util";

export const metadata: Metadata = { title: "Search results", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ trade?: string; postcode?: string; sort?: string }> }) {
  const q = await searchParams;
  const trade = findTrade(String(q.trade ?? ""));
  const oc = outcode(String(q.postcode ?? ""));
  const sort = q.sort === "newest" ? "newest" : "reviews";
  let traders: Trader[] = [];
  let failed = false;
  const sb = await db();
  if (sb && trade && oc) {
    const { data, error } = await sb.from("trader_listings").select("*").eq("status", "approved")
      .overlaps("trade_slugs", relatedSlugs(trade)).overlaps("coverage", [oc, areaOf(oc)])
      .order("featured", { ascending: false })
      .order(sort === "newest" ? "created_at" : "review_count", { ascending: false }).limit(50);
    traders = (data ?? []) as Trader[];
    failed = Boolean(error);
    if (traders.length) await sb.rpc("bump_appearances", { p_traders: traders.map((t) => t.id) });
  }
  const href = (s: string) => `/search?trade=${trade?.slug}&postcode=${oc}&sort=${s}`;
  return (
    <>
      <section className="bg-navy py-8"><div className="wrap"><SearchBar trade={trade?.name ?? q.trade} postcode={String(q.postcode ?? "")} /></div></section>
      <div className="wrap py-8">
        {!trade || !oc ? (
          <p>Pick a trade or job from the suggestions, or <Link href="/trades" className="underline">browse them all</Link>, and enter a UK postcode such as SW18 4AB or M1.</p>
        ) : (
          <>
            <h1 className="mb-2 text-2xl">{trade.name} results for {oc}</h1>
            {failed && <p role="alert" className="text-red-700">Search is unavailable right now. Please try again shortly.</p>}
            {traders.length > 1 && (
              <p className="mb-4 text-sm">Sort: <Link href={href("reviews")} className={sort === "reviews" ? "font-bold" : "underline"}>Most reviewed</Link> · <Link href={href("newest")} className={sort === "newest" ? "font-bold" : "underline"}>Newest</Link></p>
            )}
            <div className="grid gap-4 md:grid-cols-2">{traders.map((t) => <TraderCard key={t.id} t={t} />)}</div>
            {!failed && traders.length === 0 && (
              <div className="card">
                <p className="mb-4">No profiles for {trade.name.toLowerCase()} cover {oc} yet. Post your job and it will be shown to matching traders when they join.</p>
                <Link href={`/post-a-job?trade=${trade.slug}&postcode=${oc}`} className="btn">Post a job</Link>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
