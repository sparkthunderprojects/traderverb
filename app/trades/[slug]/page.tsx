import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TraderCard } from "@/components/Cards";
import { SearchBar } from "@/components/SearchBar";
import { SITE_URL } from "@/lib/site";
import { db } from "@/lib/supabase";
import { optionBySlug, relatedSlugs, servicesOf, tradeBySlug } from "@/lib/trades";
import type { Trader } from "@/lib/types";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const o = optionBySlug((await params).slug);
  if (!o) return {};
  const trade = o.parent ?? tradeBySlug(o.slug)!;
  return {
    title: o.parent ? `${o.name}: find local ${trade.plural}` : `Find local ${trade.plural}`,
    description: `${o.parent ? o.name : trade.blurb}. Compare local ${trade.plural} and request quotes on Traderverb.`,
    // Service pages are short, so search engines are pointed at the main trade page.
    alternates: { canonical: `/trades/${trade.slug}` },
  };
}

export default async function Page({ params }: P) {
  const o = optionBySlug((await params).slug);
  if (!o) notFound();
  const t = o.parent ?? tradeBySlug(o.slug)!;
  const services = servicesOf(t.slug);
  const sb = await db();
  const { data } = sb
    ? await sb.from("trader_listings").select("*").eq("status", "approved").overlaps("trade_slugs", relatedSlugs(o)).order("review_count", { ascending: false }).limit(6)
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
        <h1 className="mb-6 text-3xl !text-white sm:text-4xl">{o.parent ? `${o.name} near you` : `Find local ${t.plural}`}</h1>
        <SearchBar trade={o.name} />
      </div></section>
      <div className="wrap prose-page py-8">
        {o.parent && <p>{o.name} is handled by {t.plural}. <Link href={`/trades/${t.slug}`}>See everything under {t.name.toLowerCase()}</Link>.</p>}
        <p>{t.intro}</p>
        {t.jobs.length > 0 && (<><h2>Common jobs</h2><ul>{t.jobs.map((j) => <li key={j}>{j}</li>)}</ul></>)}
        <h2>Services</h2>
        <ul className="!list-none !pl-0 sm:columns-2 lg:columns-3">{services.map((x) => <li key={x.slug} className="!mb-1"><Link href={`/trades/${x.slug}`}>{x.name}</Link></li>)}</ul>
        <h2>What to check before you hire</h2><p>{t.checks}</p>
        <h2>How to get an accurate quote</h2><p>{t.prepare}</p>
        <p><Link href={`/post-a-job?trade=${o.slug}`} className="btn !no-underline">Post your job</Link></p>
        {traders.length > 0 && (<><h2>{t.name} profiles on Traderverb</h2><div className="grid gap-4 md:grid-cols-2">{traders.map((x) => <TraderCard key={x.id} t={x} />)}</div></>)}
      </div>
    </>
  );
}
