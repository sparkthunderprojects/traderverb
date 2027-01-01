import type { Metadata } from "next";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { OPTIONS, TRADES, servicesOf } from "@/lib/trades";

export const metadata: Metadata = {
  title: "All trades and services", description: "Browse every trade and service on Traderverb, from air conditioning and asbestos to windows and waste removal.",
  alternates: { canonical: "/trades" },
};
export default function Page() {
  const letters = [...new Set(TRADES.map((t) => t.name[0]))];
  return (
    <div className="wrap py-10">
      <h1 className="mb-2 text-3xl">All trades and services</h1>
      <p className="mb-5">{TRADES.length} trades covering {OPTIONS.length - TRADES.length} services.</p>
      <div className="mb-6 rounded-3xl bg-navy p-3"><SearchBar /></div>
      <nav aria-label="Jump to letter" className="mb-6 flex flex-wrap gap-2">
        {letters.map((l) => <a key={l} href={`#${l}`} className="btn-alt !px-3 !py-1">{l}</a>)}
      </nav>
      {letters.map((l) => (
        <section key={l} id={l} className="mb-8">
          <h2 className="mb-3 text-2xl">{l}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {TRADES.filter((t) => t.name[0] === l).map((t) => (
              <div key={t.slug} className="card">
                <h3 className="mb-2"><span aria-hidden="true">{t.icon} </span><Link href={`/trades/${t.slug}`} className="hover:underline">{t.name}</Link></h3>
                <ul className="space-y-1 text-sm">{servicesOf(t.slug).map((x) => <li key={x.slug}><Link href={`/trades/${x.slug}`} className="hover:underline">{x.name}</Link></li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
