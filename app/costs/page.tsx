import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/Calculator";
import { COSTS, DAY_RATES } from "@/lib/costs";

export const metadata: Metadata = { title: "Job cost guide and calculator", description: "Typical UK prices for common home jobs, with sources, and a simple estimate calculator.", alternates: { canonical: "/costs" } };

export default function Page() {
  const src = (s: string[]) => <a href={s[1]} target="_blank" rel="noopener nofollow" className="underline">{s[0]}</a>;
  return (
    <div className="wrap max-w-3xl space-y-8 py-10">
      <header>
        <h1 className="mb-2 text-3xl">What does a job cost?</h1>
        <p>Typical UK ranges published by other guides in 2026. Your price depends on the property, the materials and where you live.</p>
      </header>
      <ul className="space-y-2">
        {COSTS.map((c) => (
          <li key={c.job} className="card flex flex-wrap items-center gap-2">
            <div className="mr-auto"><p className="font-semibold text-navy">{c.job}</p><p className="text-sm text-slate-500">Source: {src(c.source)}</p></div>
            <p className="font-bold">{c.range}</p>
            <Link href={`/post-a-job?trade=${c.trade}`} className="btn-alt !py-1.5 text-sm">Get quotes</Link>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mb-3 text-xl">Day rates</h2>
        <ul className="space-y-1">{DAY_RATES.map((d) => <li key={d.trade}>{d.trade}: <strong>{d.range}</strong> ({src(d.source)})</li>)}</ul>
      </section>
      <section><h2 className="mb-3 text-xl">Estimate calculator</h2><Calculator /></section>
    </div>
  );
}
