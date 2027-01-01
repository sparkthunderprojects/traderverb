import type { Metadata } from "next";
import Link from "next/link";
import { TradeCard } from "@/components/Cards";
import { SearchBar } from "@/components/SearchBar";
import { POPULAR, tradeBySlug } from "@/lib/trades";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STEPS = [
  ["1. Search or post", "Search by trade and postcode, or describe your job once so matching traders can get in touch."],
  ["2. Compare", "Look at each profile, the areas covered, which checks we have recorded and what other customers said."],
  ["3. Choose", "Ask for written quotes, agree the scope and price directly, then leave a review when the work is done."],
];

export default function Home() {
  const ld = { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="bg-navy py-16 sm:py-24">
        <div className="wrap">
          <h1 className="max-w-2xl text-4xl !text-white sm:text-5xl">Find the right trade for the <span className="text-brand">job at home</span></h1>
          <p className="mt-4 mb-8 max-w-xl text-lg text-slate-200">Local plumbers, electricians, builders and more. Compare profiles and ask for quotes.</p>
          <SearchBar />
        </div>
      </section>
      <section className="wrap mt-14">
        <div className="mb-5 flex items-end justify-between"><h2 className="text-2xl">Popular trades</h2><Link href="/trades" className="font-semibold text-navy underline">See all</Link></div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{POPULAR.map((s) => <TradeCard key={s} trade={tradeBySlug(s)!} />)}</div>
      </section>
      <section className="mt-16 bg-mist py-14">
        <div className="wrap">
          <h2 className="mb-6 text-2xl">How Traderverb works</h2>
          <div className="grid gap-4 md:grid-cols-3">{STEPS.map(([h, p]) => <div key={h} className="card"><h3 className="mb-2">{h}</h3><p className="text-slate-600">{p}</p></div>)}</div>
        </div>
      </section>
      <section className="wrap mt-16 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border-2 border-brand p-8">
          <h2 className="mb-2 text-2xl">Not sure who you need?</h2>
          <p className="mb-5">Post your job and let traders who cover your postcode contact you.</p>
          <Link href="/post-a-job" className="btn">Post a job</Link>
        </div>
        <div className="rounded-3xl bg-navy p-8 text-slate-200">
          <h2 className="mb-2 text-2xl !text-white">Are you a tradesperson?</h2>
          <p className="mb-5">Create a business profile, choose the areas you cover and receive job requests.</p>
          <Link href="/join" className="btn">Join Traderverb</Link>
        </div>
      </section>
    </>
  );
}
