import type { Metadata } from "next";
import Link from "next/link";
import { FeatureTabs, type Shot } from "@/components/FeatureTabs";
import shots from "@/lib/featureShots.json";
import { money } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = {
  title: "Traderverb Connect features",
  description: "Job requests, quotes and invoices, sign-off, reviews, documents, fixed-price services and availability, for one flat monthly fee with no pay per lead.",
  alternates: { canonical: "/connect/features" },
};

const P = {
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z",
  check: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 12l2 2 4-4",
  chart: "M3 3v18h18M7 15l4-4 3 3 5-6",
  msg: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8",
  card: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM2 10h20",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
  star: "m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.5 5.8 21l1.4-7L2 9.3l7-.8Z",
  cam: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  pin: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  tag: "M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8ZM7 7h.01",
  cal: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4",
};
const ALL: [keyof typeof P, string, string][] = [
  ["inbox", "Job requests", "Requests in your trade and area, or sent to you directly."],
  ["check", "Accept or decline", "See the customer’s contact details only once you accept."],
  ["chart", "Job stages", "New, quoted, booked, completed or lost, with visit dates and private notes."],
  ["msg", "Messages", "Talk to the customer on the job, in one place."],
  ["file", "Quotes", "Itemised quotes your customer opens from a link."],
  ["file", "Invoices", "Numbered invoices with your business and VAT details."],
  ["card", "Your payment link", "Add Stripe, PayPal.me, SumUp, Square or GoCardless. Customers pay you directly."],
  ["pen", "Job sign-off", "Customer signs the job off on their phone."],
  ["star", "Reviews and replies", "Customers review you. You reply in public."],
  ["cam", "Photo albums", "Show your work in named albums."],
  ["pin", "Areas and trades", "Choose your trades, services and postcode areas."],
  ["tag", "Fixed-price services", "Customers book a set service at your price."],
  ["cal", "Availability", "Mark busy days. Customers see the next two weeks."],
  ["shield", "Documents and ticks", "Upload insurance and qualifications. Approved ones add a tick."],
  ["chart", "Your numbers", "Search appearances, profile views and jobs accepted."],
  ["check", "To do list", "A reminder when a document expires or a request is waiting."],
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
      <span className="connect-page hidden" />
      <section className="overflow-hidden" style={{ backgroundColor: "#fc8c38" }}>
        <div className="lg:grid lg:min-h-[640px] lg:grid-cols-2">
          <div className="py-14 pl-4 pr-6 sm:pl-6 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12 lg:pl-10">
            <p className="text-sm font-semibold text-navy">Traderverb Connect features</p>
            <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.07] sm:text-5xl lg:text-[54px]">Everything you need to win the job and get paid.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#0b1d3f]">One account for job requests, quotes, invoices, sign-off, reviews and the documents customers ask for. One flat fee. No pay per lead.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/join" className="btn !bg-navy !text-white">Join Traderverb</Link><Link href="/connect#costs" className="btn-alt">See plans</Link></div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="hidden items-center justify-center p-6 lg:flex"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="max-h-[560px] w-full object-contain" /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="h-56 px-4 pb-10 lg:hidden"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="h-full w-full object-contain object-right" /></div>
        </div>
      </section>

      <section className="bg-navy py-10 text-center text-white" aria-label="No pay per lead">
        <h2 className="wrap text-2xl font-extrabold !text-white sm:text-3xl">Sixteen tools. One flat fee. No pay per lead.</h2>
      </section>

      <section id="tools" className="wrap scroll-mt-6 py-16 sm:py-20" aria-labelledby="inacc">
        <p className="text-[13px] font-bold text-brand-dark">What you get</p>
        <h2 id="inacc" className="mt-2 text-3xl font-extrabold">Everything in your account</h2>
        <FeatureTabs shots={shots as Shot[]} />
      </section>

      <section className="wrap pb-16 sm:pb-20" aria-labelledby="all-h">
        <h2 id="all-h" className="text-3xl font-extrabold">Every feature, in one list</h2>
        <p className="mt-3 text-lg text-slate-600">Everything below is included in both plans.</p>
        <ul className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {ALL.map(([i, t, d]) => (
            <li key={t} className="rounded-[14px] border border-slate-200 bg-white p-[18px]">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand/15"><svg className="h-5 w-5 text-navy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[i]} /></svg></span>
              <b className="mt-2.5 block text-[15px] text-navy">{t}</b>
              <span className="mt-1 block text-[13.5px] leading-snug text-slate-600">{d}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="costs" className="bg-mist scroll-mt-6 py-16 sm:py-20" aria-labelledby="costs-h">
        <div className="wrap">
          <h2 id="costs-h" className="text-3xl font-extrabold">One flat fee. No pay per lead.</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">Two plans, each a flat monthly rate that covers unlimited leads. Plans are arranged with us, and no payment is taken on this site.</p>
          <div className="mt-9 grid gap-4 md:grid-cols-2">
            {plans.map((x) => {
              const agents = x.id === "pro";
              return (
                <div key={x.id} className={`card flex flex-col ${agents ? "!border-2 !border-brand" : ""}`}>
                  {agents && <span className="mb-2 w-fit rounded-full bg-brand/15 px-3 py-0.5 text-xs font-bold text-brand-dark">Letting agents&apos; list, coming soon</span>}
                  <h3 className="text-xl">{x.name}</h3>
                  <p className="mt-2 text-3xl font-extrabold text-navy">{money(x.price_pence ?? 0)} <span className="text-sm font-semibold">+ VAT a month</span></p>
                  <p className="mt-2 text-slate-600">{x.blurb}</p>
                  <ul className="mt-4 flex-1 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700"><li>All sixteen tools</li><li>Unlimited leads included</li><li>No pay per lead</li></ul>
                  <Link href="/contact" className={`mt-5 w-fit ${agents ? "btn" : "btn-alt"}`}>Ask us</Link>
                </div>
              );
            })}
          </div>
          <p className="mt-5 text-sm text-slate-600">See how <Link href="/connect/homeverb" className="underline">Traderverb and Homeverb link</Link> for the letting agents&apos; list.</p>
        </div>
      </section>

      <section className="wrap py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-navy px-8 py-10">
          <div>
            <h2 className="text-2xl !text-white">Join Traderverb</h2>
            <p className="mt-1 text-slate-300">One flat fee. No pay per lead.</p>
          </div>
          <Link href="/join" className="btn">Join Traderverb</Link>
        </div>
      </section>
    </>
  );
}
