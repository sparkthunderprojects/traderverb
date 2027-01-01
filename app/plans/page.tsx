import type { Metadata } from "next";
import Link from "next/link";
import { billingOn } from "@/lib/billing";
import { money } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Plans for traders", description: "Traderverb membership plans for tradespeople.", alternates: { canonical: "/plans" } };

export default async function Page() {
  const sb = await db();
  const plans = (sb ? (await sb.from("plans").select("*").order("sort")).data ?? [] : []) as Plan[];
  const paid = plans.filter((x) => (x.price_pence ?? 0) > 0);
  return (
    <div className="wrap py-10">
      <h1 className="mb-2 text-3xl">Plans for traders</h1>
      <p className="mb-6">Two plans, each a flat monthly rate that covers unlimited leads. No pay per lead.{billingOn() ? " Pay by card from your dashboard." : " Plans and featured listings are arranged with us. No payment is taken on this site."}</p>
      <div className="grid gap-4 max-w-4xl md:grid-cols-2">
        {paid.map((x) => (
          <div key={x.id} className="card space-y-3">
            <h2 className="text-xl">{x.name}</h2>
            <p className="text-2xl font-bold text-navy">{`${money(x.price_pence ?? 0)} + VAT a month`}</p>
            <p>{x.blurb}</p>
            {x.monthly_jobs != null && <p className="text-sm">Accept up to {x.monthly_jobs} jobs a month.</p>}
            <Link href={billingOn() ? "/dashboard/billing" : "/contact"} className="btn-alt">{billingOn() ? `Choose ${x.name}` : "Ask us"}</Link>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm">Featured listings appear first in search and are labelled as paid placement.</p>
    </div>
  );
}
