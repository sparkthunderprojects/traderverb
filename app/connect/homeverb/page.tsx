import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Traderverb Connect and Homeverb",
  description: "Choose the Contractor profile on Traderverb and be on the list of tradespeople that letting agents on Homeverb can contact for repairs, maintenance and building work.",
  alternates: { canonical: "/connect/homeverb" },
};

const Arrow = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#02204f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const PROMISES = [
  ["Agents contact you directly", "Your contact details are shown to agents. We do not hold enquiries back, auto-assign jobs or sell them on."],
  ["No rankings from us", "Homeverb does not publish league tables of tradespeople. Anything that is paid for, such as a featured listing, is labelled as paid."],
  ["You control your profile", "Your wording, your trade, your areas. We show what you tell us, and say when it is stated by you."],
];
const STEPS = [
  ["Create a Traderverb account", "Sign up on traderverb.co.uk."],
  ["Choose the Contractor profile", "Pick the Contractor profile plan."],
  ["Complete your profile", "Say what you do and where you work."],
  ["Be on the list", "Letting agents can find you and get in touch, once the list opens."],
];
const Logo = ({ src, alt }: { src: string; alt: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} height={26} className="mb-4 h-[26px] w-auto self-start" />
);

export default function Page() {
  return (
    <>
      <span className="connect-page hidden" />
      <div className="bg-navy text-white">
        <div className="flex h-11 w-full items-center gap-6 px-4 sm:px-6 lg:px-10 overflow-x-auto whitespace-nowrap text-sm font-medium">
          <Link href="/connect" className="border-r border-white/30 pr-6 font-bold">Traderverb Connect</Link>
          <Link href="/connect#tools">Tools</Link><Link href="/connect#costs">Plans</Link><span className="border-b-2 border-brand">Homeverb</span><a href="#start">How to start</a>
          <Link href="/join" className="ml-auto rounded-full bg-brand px-4 py-1 font-bold text-navy">Join Traderverb</Link>
        </div>
      </div>

      <section className="overflow-hidden" style={{ backgroundColor: "#fc8c38" }}>
        <div className="lg:grid lg:min-h-[880px] lg:grid-cols-2">
          <div className="py-14 sm:py-20 lg:flex lg:flex-col lg:justify-center lg:py-12" style={{ paddingLeft: "max(1rem, calc((100vw - 72rem) / 2 + 1.5rem))", paddingRight: "1.5rem" }}>
            <p className="text-sm font-semibold text-navy">Traderverb Connect and Homeverb</p>
            <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.07] sm:text-5xl lg:text-[54px]">Be on the list letting agents contact.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#0b1d3f]">Homeverb is where letting agents run the homes they manage. Choose the Contractor profile on Traderverb and you are added to the list of tradespeople those agents can contact for repairs, maintenance and building work.</p>
            <div className="mt-5 inline-flex w-fit items-center gap-2.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white"><i className="inline-block h-2 w-2 rounded-full bg-brand" />The letting agents&apos; list is coming soon</div>
            <div className="mt-3.5 max-w-lg rounded-[14px] bg-navy px-5 py-4 text-white"><b className="block text-lg">No pay per lead.</b><span className="text-[15px] text-slate-200">The flat monthly fee covers unlimited leads.</span></div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/join" className="inline-flex items-center justify-center rounded-full bg-navy px-7 py-3.5 font-semibold text-white transition hover:bg-[#0b2f6b]">Join Traderverb</Link>
              <a href="#plan" className="inline-flex items-center justify-center rounded-full border-[1.5px] border-navy px-7 py-3.5 font-semibold text-navy transition hover:bg-white/30">See the plan</a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="hidden items-center justify-center p-6 lg:flex"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="max-h-[560px] w-full object-contain" /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="h-56 px-4 pb-10 lg:hidden"><img src="/traders-banner.webp" alt="" width={1400} height={983} className="h-full w-full object-contain object-right" /></div>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20" aria-labelledby="fit">
        <h2 id="fit" className="text-3xl">How the two sites fit together</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">You work from Traderverb. Letting agents work from Homeverb. The list is the link between you.</p>
        <div className="mt-10 grid items-stretch gap-3 lg:grid-cols-[1fr_56px_1fr_56px_1fr]">
          <div className="card flex flex-col !p-6"><Logo src="/logo.png" alt="Traderverb" /><span className="mb-2 text-xs font-bold text-brand-dark">You, on Traderverb</span><h3 className="text-xl">Choose the Contractor profile</h3><p className="mt-2 leading-relaxed text-slate-600">Sign up on Traderverb, complete your profile and choose the Contractor profile plan.</p></div>
          <div className="hidden items-center justify-center lg:flex"><Arrow /></div>
          <div className="card flex flex-col !border-2 !border-brand !bg-[#fffaf5] !p-6"><span className="mb-2 text-xs font-bold text-brand-dark">The list</span><h3 className="text-xl">You are on the list</h3><p className="mt-2 leading-relaxed text-slate-600">Tradespeople on the Contractor profile appear on the list of tradespeople that letting agents can contact.</p></div>
          <div className="hidden items-center justify-center lg:flex"><Arrow /></div>
          <div className="card flex flex-col !p-6"><Logo src="/homeverb-logo.png" alt="Homeverb" /><span className="mb-2 text-xs font-bold text-brand-dark">Letting agents, on Homeverb</span><h3 className="text-xl">An agent contacts you</h3><p className="mt-2 leading-relaxed text-slate-600">When repairs, maintenance or building work is needed, the agent looks through the list, chooses who to contact and gets in touch with you directly.</p></div>
        </div>
      </section>

      <section className="bg-mist py-16 sm:py-20" aria-labelledby="two">
        <div className="wrap">
          <h2 id="two" className="text-3xl">Two sites, one job each</h2>
          <p className="mt-3 text-lg text-slate-600">You only need an account on Traderverb.</p>
          <div className="mt-9 grid gap-4 md:grid-cols-2">
            <div className="card flex flex-col !p-6"><Logo src="/logo.png" alt="Traderverb" /><h3 className="text-xl">Traderverb</h3><p className="mt-2 text-slate-600">Your account, for running your trade business.</p>
              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700"><li>Your profile, photos and reviews</li><li>Job requests, quotes and invoices</li><li>Documents and expiry alerts</li><li>Your Contractor profile plan</li></ul></div>
            <div className="card flex flex-col !p-6"><Logo src="/homeverb-logo.png" alt="Homeverb" /><h3 className="text-xl">Homeverb</h3><p className="mt-2 text-slate-600">The property site letting agents use to manage the homes they look after.</p>
              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-700"><li>Agents keep a record of repairs on homes they manage</li><li>Agents look through the list for a tradesperson</li><li>Agents contact you directly</li><li>Nothing for you to sign up to on Homeverb</li></ul></div>
          </div>
        </div>
      </section>

      <section id="plan" className="wrap scroll-mt-6 py-16 sm:py-20" aria-labelledby="get">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 id="get" className="text-3xl">What you get on the Contractor profile</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">Everything in Standard, plus a place on the list letting agents can contact. One flat monthly fee, with no pay per lead.</p>
            <div className="mt-5 space-y-3 text-[15px] text-slate-700">
              {["Agents contact you directly. We do not hold enquiries back, auto-assign jobs or sell them on.", "Homeverb does not publish rankings or league tables of tradespeople.", "Your wording, your trade, your areas. We show what you tell us and say it is stated by you."].map((t) => <div key={t} className="border-l-[3px] border-brand pl-3.5 leading-normal">{t}</div>)}
            </div>
          </div>
          <div className="rounded-[20px] border-2 border-brand bg-white p-7">
            <span className="mb-2 inline-block rounded-full bg-brand/15 px-3 py-0.5 text-xs font-bold text-brand-dark">Letting agents&apos; list, coming soon</span>
            <h3 className="text-[22px]">Contractor profile</h3>
            <p className="mt-2 text-3xl font-extrabold text-navy">£40.00 <span className="text-sm font-semibold">+ VAT a month</span></p>
            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[15px] text-slate-700"><li>A place on the list letting agents can contact</li><li>Everything in Standard: requests, quotes, invoices, documents, reviews</li><li>Unlimited leads included</li><li>No pay per lead</li></ul>
            <Link href="/contact" className="btn mt-5 inline-flex w-fit">Ask us</Link>
          </div>
        </div>
      </section>

      <section className="bg-navy py-16 text-slate-200 sm:py-20" aria-labelledby="treat">
        <div className="wrap">
          <h2 id="treat" className="text-3xl !text-white">How we treat tradespeople</h2>
          <p className="mt-3 text-lg text-slate-300">The same promises on both sites, written down so you can hold us to them.</p>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {PROMISES.map(([h, p]) => <div key={h} className="rounded-2xl border border-white/20 bg-white/5 p-6"><h3 className="text-lg !text-white">{h}</h3><p className="mt-2 leading-relaxed text-slate-300">{p}</p></div>)}
          </div>
        </div>
      </section>

      <section id="start" className="scroll-mt-6 bg-mist py-16 sm:py-20" aria-labelledby="steps">
        <div className="wrap">
          <h2 id="steps" className="text-3xl">Get on the list in four steps</h2>
          <ol className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([h, p]) => <li key={h} className="border-t-[3px] border-navy pt-4"><h3 className="text-base">{h}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="wrap py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-navy px-8 py-10">
          <div>
            <h2 className="text-2xl !text-white">Create an account and choose the Contractor profile</h2>
            <p className="mt-1 text-slate-300">Plans are arranged with us, and no payment is taken on this site.</p>
          </div>
          <Link href="/join" className="btn">Join Traderverb</Link>
        </div>
        <p className="mt-8 text-[15px] text-slate-600">Homeverb has a matching page for tradespeople: <a href="https://homeverb.co.uk/360/tradespeople" className="font-bold text-navy underline">Homeverb 360 for tradespeople</a> on homeverb.co.uk.</p>
      </section>
    </>
  );
}
