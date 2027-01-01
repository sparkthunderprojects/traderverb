import type { Metadata } from "next";
import Link from "next/link";
import { money } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = {
  title: "Traderverb for traders",
  description: "Create a trade profile, receive job requests, send quotes and invoices and keep your insurance and qualifications in date.",
  alternates: { canonical: "/for-traders" },
};

const I = "h-5 w-5 text-navy";
const icon = (d: string) => (
  <svg className={I} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const FEATURES = [
  { icon: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z", title: "Job requests", text: "Requests that match your trades and postcodes arrive in one list, and customers can also send a request straight to you." },
  { icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5", title: "Quotes and invoices", text: "Write numbered quotes and invoices with your own business details, and share them with the customer." },
  { icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4", title: "Documents and expiry alerts", text: "Upload insurance and qualifications so they can be checked, and see what has expired or is about to." },
  { icon: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", title: "Job sign-off", text: "Record what was done and get it signed off when the job is finished." },
  { icon: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", title: "Profile, photos and reviews", text: "Show photos of your work and a cover image, and reply publicly to the reviews customers leave." },
  { icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", title: "Services and availability", text: "Offer fixed-price services customers can ask for, and mark the days you are busy." },
];
const STEPS = [
  ["Create an account", "Sign up with your email."],
  ["Submit your business profile", "Trades, areas you cover, contact details and a description."],
  ["We review it", "Your profile stays private until it is approved."],
  ["Start receiving requests", "Approved traders appear in searches for their trades and postcodes."],
];
const PROMISES = [
  ["Reviews are checked, not edited", "Reviews need an account, are checked before they appear and cannot be edited or removed by traders. You can reply publicly."],
  ["A badge means one recorded check", "When we record a check for your business, it is shown as that specific check. It is never described as a guarantee of workmanship."],
  ["Paid placement is labelled", "Featured listings appear first in search and are always labelled as paid placement."],
];
const FALLBACK: Plan[] = [
  { id: "plus", name: "Standard", sort: 2, price_pence: 2000, monthly_jobs: null, blurb: "Profile, photos, reviews, job requests, quotes and invoices, for one flat monthly rate." },
  { id: "pro", name: "Contractor profile", sort: 3, price_pence: 4000, monthly_jobs: null, blurb: "Everything in Standard, and a place on the list of tradespeople that letting agents can contact." },
] as Plan[];

export default async function Page() {
  const sb = await db();
  const fromDb = sb ? ((await sb.from("plans").select("*").order("sort")).data ?? []) as Plan[] : [];
  const plans = (fromDb.length ? fromDb : FALLBACK).filter((x) => (x.price_pence ?? 0) > 0);
  return (
    <>
      <section className="overflow-hidden" style={{ backgroundColor: "#fc8c38" }}>
        <div className="lg:grid lg:min-h-[880px] lg:grid-cols-2">
          <div className="py-14 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12" style={{ paddingLeft: "max(1rem, calc((100vw - 72rem) / 2 + 1.5rem))", paddingRight: "1.5rem" }}>
            <p className="text-sm font-semibold text-navy">Traderverb for traders</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] sm:text-5xl">Run your trade business from one place.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#0b1d3f]">Create a profile, receive job requests for your trades and postcodes, send quotes and invoices, and keep your insurance and qualifications in date.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/join" className="inline-flex items-center justify-center rounded-full bg-navy px-7 py-3.5 font-semibold text-white transition hover:bg-[#0b2f6b]">Join Traderverb</Link>
              <Link href="#plans" className="inline-flex items-center justify-center rounded-full border-[1.5px] border-navy px-7 py-3.5 font-semibold text-navy transition hover:bg-white/30">See the plans</Link>
            </div>
            <p className="mt-6 max-w-lg text-sm text-[#0b1d3f]">For plumbers, electricians, builders, roofers, decorators and other trades. You agree the work and the price directly with your customer.</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="hidden items-center justify-center p-6 lg:flex"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="max-h-[560px] w-full object-contain" /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="h-56 px-4 pb-10 lg:hidden"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="h-full w-full object-contain object-right" /></div>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20" aria-labelledby="feat">
        <h2 id="feat" className="text-3xl">Everything in one dashboard</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">The tools a working trade needs, so the paperwork does not run your week.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15">{icon(f.icon)}</span>
              <h3 className="text-lg">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-mist py-16 sm:py-20" aria-labelledby="start">
        <div className="wrap">
          <h2 id="start" className="text-3xl">Getting started</h2>
          <ol className="mt-9 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([h, p], i) => (
              <li key={h}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 text-base">{h}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="plans" className="wrap scroll-mt-6 py-16 sm:py-20" aria-labelledby="plansh">
        <h2 id="plansh" className="text-3xl">Plans</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">Two plans, each a flat monthly rate. Plans are arranged with us, and no payment is taken on this site.</p>
        <div className="mt-9 grid max-w-4xl gap-4 md:grid-cols-2">
          {plans.map((x) => {
            const agents = x.id === "pro";
            return (
              <div key={x.id} className={`card flex flex-col ${agents ? "!border-2 !border-brand" : ""}`}>
                {agents && <span className="mb-2 w-fit rounded-full bg-brand/15 px-3 py-0.5 text-xs font-bold text-brand-dark">Letting agents&apos; list, coming soon</span>}
                <h3 className="text-xl">{x.name}</h3>
                <p className="mt-2 text-2xl font-bold text-navy">{x.price_pence == null ? "Price to be announced" : <>{money(x.price_pence ?? 0)} <span className="text-sm font-semibold">+ VAT a month</span></>}</p>
                <p className="mt-2 flex-1 text-slate-600">{x.blurb}</p>
                <Link href="/contact" className="btn-alt mt-5 w-fit">Ask us</Link>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-navy py-16 text-slate-200 sm:py-20" aria-labelledby="treat">
        <div className="wrap">
          <h2 id="treat" className="text-3xl !text-white">How we treat traders</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-300">Written down, so you can hold us to it.</p>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {PROMISES.map(([h, p]) => (
              <div key={h} className="rounded-3xl border border-white/15 bg-white/[0.06] p-6">
                <h3 className="text-lg !text-white">{h}</h3>
                <p className="mt-2 leading-relaxed text-slate-300">{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-navy px-8 py-10">
          <div>
            <h2 className="text-2xl !text-white">Ready to start?</h2>
            <p className="mt-1 text-slate-300">Create an account and submit your business profile.</p>
          </div>
          <Link href="/join" className="btn">Join Traderverb</Link>
        </div>
      </section>
    </>
  );
}
