import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TraderCard } from "@/components/Cards";
import { SearchBar } from "@/components/SearchBar";
import { SITE_URL } from "@/lib/site";
import { db } from "@/lib/supabase";
import { tradeBySlug } from "@/lib/trades";
import type { Trader } from "@/lib/types";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = tradeBySlug((await params).slug);
  if (!t) return {};
  return { title: `Find local ${t.plural}`, description: `${t.blurb}. Compare local ${t.plural} and request quotes on Traderverb.`, alternates: { canonical: `/trades/${t.slug}` } };
}

export default async function Page({ params }: P) {
  const t = tradeBySlug((await params).slug);
  if (!t) notFound();
  const sb = await db();
  const { data } = sb
    ? await sb.from("trader_listings").select("*").eq("status", "approved").contains("trade_slugs", [t.slug]).order("review_count", { ascending: false }).limit(6)
    : { data: null };
  const traders = (data ?? []) as Trader[];
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "All trades", item: `${SITE_URL}/trades` },
    { "@type": "ListItem", position: 2, name: t.name, item: `${SITE_URL}/trades/${t.slug}` },
  ] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="bg-navy py-12"><div className="wrap">
        <h1 className="mb-6 text-3xl !text-white sm:text-4xl">Find local {t.plural}</h1>
        <SearchBar trade={t.slug} />
      </div></section>
      <div className="wrap prose-page py-8">
        <p>{t.intro}</p>
        <h2>Common jobs</h2><ul>{t.jobs.map((j) => <li key={j}>{j}</li>)}</ul>
        <h2>What to check before you hire</h2><p>{t.checks}</p>
        <h2>How to get an accurate quote</h2><p>{t.prepare}</p>
        <p><Link href={`/post-a-job?trade=${t.slug}`} className="btn !no-underline">Post your job</Link></p>
        {traders.length > 0 && (<><h2>{t.name} profiles on Traderverb</h2><div className="grid gap-4 md:grid-cols-2">{traders.map((x) => <TraderCard key={x.id} t={x} />)}</div></>)}
      </div>
    </>
  );
}
