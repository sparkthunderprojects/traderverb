import type { Metadata } from "next";
import Link from "next/link";
import { money } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = {
  title: "Traderverb Connect, for tradespeople",
  description: "One flat monthly fee, no pay per lead. Get job requests, send quotes and invoices, and keep your insurance and qualifications in date.",
  alternates: { canonical: "/connect" },
};

const svg = (d: string, cls = "h-5 w-5 text-brand-dark") => (
  <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const CARDS = [
  { icon: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z", title: "Job requests", text: "Requests that match your trades and postcodes arrive in one list.", pts: ["No fee per lead, unlimited leads included", "Customers can also send a request straight to you", "Track each job from new to completed"] },
  { icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5", title: "Quotes and invoices", text: "Write numbered quotes and invoices with your own business details.", pts: ["Shared with the customer by link", "Quotes and invoices kept with the job", "Your details, your numbering"] },
  { icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4", title: "Documents and expiry alerts", text: "Keep insurance and qualifications in one place.", pts: ["Upload documents so they can be checked", "See what has expired or is about to", "A badge shows the check we recorded"] },
  { icon: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", title: "Job sign-off", text: "Record what was done and get it signed off.", pts: ["A sign-off link for the customer", "Work recorded against the job", "Kept with your job history"] },
  { icon: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", title: "Profile, photos and reviews", text: "Show your work and let customers see what others say.", pts: ["Photo albums and a cover image", "Reviews are checked before they appear", "Reply publicly to every review"] },
  { icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", title: "Services and availability", text: "Offer fixed-price services customers can ask for.", pts: ["List the services you sell at a set price", "Mark the days you are busy", "Customers see what you offer"] },
];
const PROMISES = [
  ["Reviews are checked, not edited", "Reviews need an account, are checked before they appear and cannot be edited or removed by traders. You can reply publicly."],
  ["A badge means one recorded check", "When we record a check for your business, it is shown as that specific check. It is never described as a guarantee of workmanship."],
  ["Paid placement is labelled", "Featured listings appear first in search and are always labelled as paid placement."],
];
const STEPS = [
  ["Create your account", "Sign up with your email."],
  ["Submit your business profile", "Your trades, the areas you cover, contact details and a description."],
  ["We review it", "Your profile stays private until it is approved, then you appear in searches for your trades and postcodes."],
];
const FALLBACK: Plan[] = [
  { id: "plus", name: "Standard", sort: 2, price_pence: 2000, monthly_jobs: null, blurb: "Profile, photos, reviews, job requests, quotes and invoices, for one flat monthly rate." },
  { id: "pro", name: "Contractor profile", sort: 3, price_pence: 4000, monthly_jobs: null, blurb: "Everything in Standard, and a place on the list of tradespeople that letting agents can contact." },
] as Plan[];

const pill = (tone: string) => `inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tone}`;
const Row = ({ t, d, tag, tone }: { t: string; d: string; tag: string; tone: string }) => (
  <div className="mt-2 flex items-center gap-3 rounded-[10px] border border-slate-200 bg-white px-3 py-2.5 text-[13px]">
    <span><b className="block text-navy">{t}</b><span className="text-xs text-slate-500">{d}</span></span>
    <em className={`ml-auto not-italic ${pill(tone)}`}>{tag}</em>
  </div>
);
const ORANGE = "bg-[#ffe7d2] text-[#9a4300]", GREEN = "bg-green-100 text-green-800", AMBER = "bg-amber-100 text-amber-800", RED = "bg-red-100 text-red-800", BLUE = "bg-blue-100 text-blue-800";

export default async function Page() {
  const sb = await db();
  const fromDb = sb ? ((await sb.from("plans").select("*").order("sort")).data ?? []) as Plan[] : [];
  const plans = (fromDb.length ? fromDb : FALLBACK).filter((x) => (x.price_pence ?? 0) > 0);
  return (
    <>
      <span className="connect-page hidden" />
      <div className="bg-navy text-white">
        <div className="flex h-11 w-full items-center gap-6 px-4 sm:px-6 lg:px-10 overflow-x-auto whitespace-nowrap text-sm font-medium">
          <b className="border-r border-white/30 pr-6">Traderverb Connect</b>
          <a href="#tools">Tools</a><a href="#costs">Plans</a><Link href="/connect/homeverb">Homeverb</Link><a href="#start">How to start</a>
          <Link href="/join" className="ml-auto rounded-full bg-brand px-4 py-1 font-bold text-navy">Join Traderverb</Link>
        </div>
      </div>

      <section className="overflow-hidden" style={{ backgroundColor: "#fc8c38" }}>
        <div className="lg:grid lg:min-h-[880px] lg:grid-cols-2">
          <div className="py-14 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12" style={{ paddingLeft: "max(1rem, calc((100vw - 72rem) / 2 + 1.5rem))", paddingRight: "1.5rem" }}>
            <p className="text-sm font-semibold text-navy">Traderverb Connect, for tradespeople</p>
            <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.07] sm:text-5xl lg:text-[54px]">Be found. Quote fast. Keep the paperwork straight.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#0b1d3f]">Traderverb Connect is where plumbers, electricians, builders, roofers and decorators get job requests, send quotes and invoices, and keep their insurance and qualifications in date.</p>
            <div className="mt-6 max-w-lg rounded-[14px] bg-navy px-5 py-4 text-white"><b className="block text-lg">No pay per lead.</b><span className="text-[15px] text-slate-200">One flat monthly fee covers unlimited leads.</span></div>
            <div className="mt-4 flex max-w-lg flex-col gap-2.5">
              {[["/join", "I want job requests in my area", "For the trades and postcodes you choose"], ["/join", "I want to send quotes and invoices", "Numbered, with your own business details"], ["#costs", "I want letting agents to find me", "The Contractor profile plan, coming soon"]].map(([h, t, s]) => (
                <Link key={t} href={h} className="flex items-center gap-3 rounded-[14px] border border-navy/20 bg-white/30 px-4 py-3 hover:bg-white/45">
                  <span><b className="block text-[15px] text-navy">{t}</b><span className="text-[13px] text-[#0b1d3f]">{s}</span></span>
                  <span className="ml-auto whitespace-nowrap text-[13px] font-bold text-navy">Start &rarr;</span>
                </Link>
              ))}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="hidden items-center justify-center p-6 lg:flex"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="max-h-[560px] w-full object-contain" /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="h-56 px-4 pb-10 lg:hidden"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="h-full w-full object-contain object-right" /></div>
        </div>
      </section>

      <section className="bg-navy py-14 text-white sm:py-16" aria-labelledby="nppl">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 id="nppl" className="text-4xl font-extrabold !text-white sm:text-[40px]">No pay per lead.</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-slate-300">One flat monthly fee covers every lead that comes your way. You are never charged per lead, so a busy month costs the same as a quiet one.</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[["1 fee", "A flat monthly rate, plus VAT"], ["Unlimited", "Leads included in the fee"], ["£0", "Charged per lead"]].map(([b, s]) => (
              <div key={b} className="rounded-2xl border border-white/20 bg-white/5 px-3 py-5 sm:px-4"><b className="block text-lg font-extrabold text-brand sm:text-2xl">{b}</b><span className="mt-1.5 block text-sm leading-snug text-slate-200">{s}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section id="tools" className="wrap scroll-mt-6 py-16 sm:py-20" aria-labelledby="tools-h">
        <h2 id="tools-h" className="text-3xl">Choose what you need</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">Everything a working trade needs, in one dashboard.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c) => (
            <div key={c.title} className="card flex flex-col">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15">{svg(c.icon)}</span>
              <h3 className="text-lg">{c.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{c.text}</p>
              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700">{c.pts.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
          <div className="card flex flex-col !border-2 !border-brand">
            <span className="mb-2 w-fit rounded-full bg-brand/15 px-3 py-0.5 text-xs font-bold text-brand-dark">Coming soon</span>
            <h3 className="text-lg">Letting agents&apos; list</h3>
            <p className="mt-2 leading-relaxed text-slate-600">Be on the list of tradespeople that letting agents can contact.</p>
            <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700"><li>Part of the Contractor profile plan</li><li>Repairs, maintenance and building work</li><li>Letting agents contact you directly</li></ul>
          </div>
        </div>
      </section>

      <section className="bg-mist py-16 sm:py-20" aria-labelledby="dash-h">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="grid grid-cols-[150px_1fr] overflow-hidden rounded-2xl border border-slate-300 bg-white sm:grid-cols-[176px_1fr]">
              <div className="bg-navy py-4 text-[13px] text-slate-300">
                <b className="block px-4 pb-3 text-white">Example Plumbing &amp; Heating</b>
                {["Overview", "Job requests", "Quotes", "Invoices", "Documents", "Messages", "Photos", "My profile"].map((x, i) => <div key={x} className={i === 0 ? "border-l-[3px] border-brand bg-white/10 px-[13px] py-2 text-white" : "px-4 py-2"}>{x}</div>)}
              </div>
              <div className="bg-slate-50 p-4 sm:p-5">
                <h4 className="text-[17px] font-bold text-navy">Good morning</h4>
                <div className="text-xs text-slate-500">Needs you today</div>
                <Row t="Reply to a new request" d="Radiator not heating" tag="New" tone={ORANGE} />
                <Row t="Insurance document needs renewing" d="Public liability" tag="Expires soon" tone={AMBER} />
                <Row t="Quote sent, waiting for the customer" d="Bathroom refit" tag="Quoted" tone={BLUE} />
                <Row t="Sign-off requested" d="Boiler service" tag="Completed" tone={GREEN} />
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[["New", "Radiator not heating"], ["Quoted", "Bathroom refit"], ["Booked", "Fence repair"], ["Completed", "Boiler service"]].map(([a, b]) => (
                    <div key={a} className="rounded-[10px] bg-slate-200/60 p-2 text-[11px] font-bold text-navy">{a}<span className="mt-1.5 block rounded-md border border-slate-200 bg-white px-1.5 py-1.5 font-medium leading-tight text-slate-600">{b}</span></div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">Example data shown for illustration.</p>
          </div>
          <div>
            <h2 id="dash-h" className="text-3xl">One dashboard, from first request to finished job</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">Every job moves through the same four stages, so you can see what needs a reply, a quote or a signature at a glance.</p>
            <div className="mt-5 space-y-3 text-[15px] text-slate-700">
              {["Requests, messages and quotes for one job sit together.", "Your to-do list shows what to do next, including documents about to expire.", "See how often your profile is viewed and how often it appears in searches."].map((t) => <div key={t} className="border-l-[3px] border-brand pl-3.5 leading-normal">{t}</div>)}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20" aria-labelledby="quote-h">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <h2 id="quote-h" className="text-3xl">Quotes that look professional</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">Write a numbered quote in your own name, and send the customer a link. Send an invoice when the job is done.</p>
            <div className="mt-5 space-y-3 text-[15px] text-slate-700">
              {["Your business details and your own numbering.", "The customer sees the quote on their phone, with nothing to install.", "Quotes and invoices stay with the job they belong to."].map((t) => <div key={t} className="border-l-[3px] border-brand pl-3.5 leading-normal">{t}</div>)}
            </div>
          </div>
          <div>
            <div className="rounded-xl border border-slate-300 bg-white p-6 text-[13px] text-slate-700 sm:p-7">
              <div className="flex items-start justify-between"><div><h4 className="text-xl font-bold text-navy">Quote Q-0042</h4><div className="mt-1">Example Plumbing &amp; Heating</div></div><span className={pill(GREEN)}>Sent</span></div>
              <table className="mt-4 w-full border-collapse"><thead><tr className="text-left text-[11px] text-slate-500"><th className="border-b border-slate-100 py-2 font-semibold">Item</th><th className="border-b border-slate-100 py-2 text-right font-semibold">Amount</th></tr></thead>
                <tbody><tr><td className="border-b border-slate-100 py-2.5">Labour, replace radiator valve</td><td className="border-b border-slate-100 py-2.5 text-right">£180.00</td></tr><tr><td className="border-b border-slate-100 py-2.5">Parts and materials</td><td className="border-b border-slate-100 py-2.5 text-right">£64.50</td></tr></tbody></table>
              <div className="mt-3.5 flex justify-between text-[15px] font-bold text-navy"><span>Total</span><span>£244.50</span></div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">Example data shown for illustration.</p>
          </div>
        </div>
      </section>

      <section className="bg-mist py-16 sm:py-20" aria-labelledby="docs-h">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="rounded-xl border border-slate-300 bg-white p-6">
              <h4 className="text-[17px] font-bold text-navy">Your documents</h4>
              <Row t="Public liability insurance" d="Insurance" tag="Check recorded" tone={GREEN} />
              <Row t="Gas Safe registration" d="Qualification" tag="Expires soon" tone={AMBER} />
              <Row t="Electrical qualification" d="Qualification" tag="Expired" tone={RED} />
            </div>
            <p className="mt-2.5 text-xs text-slate-500">Example data shown for illustration.</p>
          </div>
          <div>
            <h2 id="docs-h" className="text-3xl">Paperwork that stays in date</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">Upload your insurance and qualifications once. Traderverb flags what has expired or is about to, so it never catches you out.</p>
            <div className="mt-5 space-y-3 text-[15px] text-slate-700">
              {["When we record a check, the badge names that specific check.", "A badge is never a guarantee of workmanship."].map((t) => <div key={t} className="border-l-[3px] border-brand pl-3.5 leading-normal">{t}</div>)}
            </div>
          </div>
        </div>
      </section>

      <section id="costs" className="wrap scroll-mt-6 py-16 sm:py-20" aria-labelledby="costs-h">
        <h2 id="costs-h" className="text-3xl">One flat fee. No pay per lead.</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">Two plans, each a flat monthly rate that covers unlimited leads. Plans are arranged with us, and no payment is taken on this site.</p>
        <div className="mt-9 grid max-w-4xl gap-4 md:grid-cols-2">
          {plans.map((x) => {
            const agents = x.id === "pro";
            return (
              <div key={x.id} className={`card flex flex-col ${agents ? "!border-2 !border-brand" : ""}`}>
                {agents && <span className="mb-2 w-fit rounded-full bg-brand/15 px-3 py-0.5 text-xs font-bold text-brand-dark">Letting agents&apos; list, coming soon</span>}
                <h3 className="text-xl">{x.name}</h3>
                <p className="mt-2 text-3xl font-extrabold text-navy">{money(x.price_pence ?? 0)} <span className="text-sm font-semibold">+ VAT a month</span></p>
                <p className="mt-2 text-slate-600">{x.blurb}</p>
                <ul className="mt-4 flex-1 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700"><li>Unlimited leads included</li><li>No pay per lead</li></ul>
                <Link href="/contact" className={`mt-5 w-fit ${agents ? "btn" : "btn-alt"}`}>Ask us</Link>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-navy py-16 text-slate-200 sm:py-20" aria-labelledby="treat">
        <div className="wrap">
          <h2 id="treat" className="text-3xl !text-white">How we treat traders</h2>
          <p className="mt-3 text-lg text-slate-300">Written down, so you can hold us to it.</p>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {PROMISES.map(([h, p]) => <div key={h} className="rounded-2xl border border-white/20 bg-white/5 p-6"><h3 className="text-lg !text-white">{h}</h3><p className="mt-2 leading-relaxed text-slate-300">{p}</p></div>)}
          </div>
        </div>
      </section>

      <section id="start" className="bg-mist scroll-mt-6 py-16 sm:py-20" aria-labelledby="start-h">
        <div className="wrap">
          <h2 id="start-h" className="text-3xl">Get started in three steps</h2>
          <ol className="mt-9 grid gap-8 md:grid-cols-3">
            {STEPS.map(([h, p]) => <li key={h} className="border-t-[3px] border-navy pt-4"><h3 className="text-base">{h}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="wrap py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-navy px-8 py-10">
          <div>
            <h2 className="text-2xl !text-white">Create an account and get started</h2>
            <p className="mt-1 text-slate-300">Submit your business profile and we will review it.</p>
          </div>
          <Link href="/join" className="btn">Join Traderverb</Link>
        </div>
      </section>
    </>
  );
}
