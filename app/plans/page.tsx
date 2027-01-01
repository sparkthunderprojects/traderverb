import type { Metadata } from "next";
import Link from "next/link";
import { money } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Plans for traders", description: "Traderverb membership plans for tradespeople.", alternates: { canonical: "/plans" } };

export default async function Page() {
  const sb = await db();
  const plans = (sb ? (await sb.from("plans").select("*").order("sort")).data ?? [] : []) as Plan[];
  return (
    <div className="wrap py-10">
      <h1 className="mb-2 text-3xl">Plans for traders</h1>
      <p className="mb-6">Start free. Paid plans and featured listings are arranged with us. No payment is taken on this site.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((x) => (
          <div key={x.id} className="card space-y-3">
            <h2 className="text-xl">{x.name}</h2>
            <p className="text-2xl font-bold text-navy">{x.price_pence == null ? "Price to be announced" : x.price_pence === 0 ? "Free" : `${money(x.price_pence)} + VAT a month`}</p>
            <p>{x.blurb}</p>
            {x.monthly_jobs != null && <p className="text-sm">Accept up to {x.monthly_jobs} jobs a month.</p>}
            <Link href={x.price_pence === 0 ? "/join" : "/contact"} className="btn-alt">{x.price_pence === 0 ? "Join free" : "Ask us"}</Link>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm">Featured listings appear first in search and are labelled as paid placement.</p>
    </div>
  );
}
