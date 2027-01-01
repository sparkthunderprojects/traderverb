import type { Metadata } from "next";
import Link from "next/link";
import { billingOn } from "@/lib/billing";
import { openPortal, startCheckout } from "@/lib/actions-billing";
import { myListing } from "@/lib/me";
import { money } from "@/lib/money";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Plan and billing", robots: { index: false } };

const ERR: Record<string, string> = {
  closed: "Online payment is not open yet. Contact us and we will set your plan up.",
  stripe: "The payment page could not be opened. Try again in a minute.",
  nosub: "There is no subscription to manage yet.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string; err?: string }> }) {
  const q = await searchParams;
  const { sb, t, owner } = await myListing("/dashboard/billing");
  if (!owner) return (<><h1 className="text-3xl">Plan and billing</h1><p className="card">Only the account owner can see and change the plan and billing for {t.business_name}.</p></>);
  const [{ data: plans }, { data: sub }] = await Promise.all([sb.from("plans").select("*").order("sort"), sb.rpc("my_subscription")]);
  const paid = ((plans ?? []) as Plan[]).filter((x) => (x.price_pence ?? 0) > 0);
  const current = ((plans ?? []) as Plan[]).find((x) => x.id === t.plan);
  const on = billingOn();
  const subscribed = Boolean(sub?.[0]) && ["active", "trialing", "past_due"].includes(sub![0].status);
  return (
    <>
      <h1 className="text-3xl">Plan and billing</h1>
      {q.paid && <p className="card border-emerald-300 bg-emerald-50" role="status">Thank you. Your plan switches on as soon as the payment is confirmed, usually within a minute. Refresh this page to see it.</p>}
      {q.err && <p className="card border-red-300 bg-red-50" role="alert">{ERR[q.err] ?? ERR.stripe}</p>}
      <section className="card space-y-1">
        <p>Your plan: <strong>{current?.name ?? "Free"}</strong>{subscribed && sub![0].status === "past_due" && " · your last payment did not go through, so please update your card"}</p>
        {subscribed && <p className="text-sm">Billed monthly by card through Stripe. Change your card, switch plan, download invoices or cancel on Stripe&apos;s own page.</p>}
      </section>
      {subscribed && on && (
        <form action={openPortal}><button className="btn">Manage plan and invoices</button></form>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {paid.map((x) => (
          <div key={x.id} className="card space-y-3">
            <h2 className="text-xl">{x.name}</h2>
            <p className="text-2xl font-bold text-navy">{`${money(x.price_pence ?? 0)} + VAT a month`}</p>
            <p>{x.blurb}</p>
            {t.plan === x.id ? <p className="font-semibold">Your current plan</p> : on ? (
              <form action={startCheckout}><input type="hidden" name="plan" value={x.id} /><button className="btn">{subscribed ? "Switch on Stripe" : `Choose ${x.name}`}</button></form>
            ) : <Link href="/contact" className="btn-alt">Ask us</Link>}
          </div>
        ))}
      </div>
      <p className="text-sm">Flat monthly rate, unlimited leads, no pay per lead. Prices exclude VAT.</p>
      {!on && <p className="text-sm">Card payment is being set up. Until it opens, plans are arranged with us.</p>}
    </>
  );
}
