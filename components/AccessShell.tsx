import Image from "next/image";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";

const icon = (d: string) => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

/** The full-page sign-in screen for the traders address, laid out like Homeverb 360's. */
export function AccessShell({ title, subtitle, cards, side, children }: { title: string; subtitle: string; cards?: boolean; side: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="acc flex min-h-screen flex-col items-center px-4 pb-8 pt-10 sm:px-10 sm:pt-12">
      <Link href="/dashboard" className="flex items-center" aria-label="Traderverb Connect">
        <Image src="/logo-light.png" alt="Traderverb" width={214} height={36} priority unoptimized className="h-9 w-auto sm:h-10" />
        <span className="ml-3 rounded-[6px] border-[1.5px] border-white px-2.5 py-px text-sm font-bold text-white">Connect</span>
      </Link>
      <h1 className="mt-9 text-4xl font-extrabold !text-white sm:text-[44px]">{title}</h1>
      <p className="mt-3 text-center text-[17px] text-slate-200">{subtitle}</p>
      {cards && (
        <div className="mt-8 grid w-full max-w-[960px] gap-3 sm:grid-cols-2">
          <div className="rounded-[3px] border-2 border-brand bg-white/10 p-5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-navy">{icon("M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4Z")}</span>
            <b className="mt-4 block text-lg">Tradespeople</b>
            <span className="mt-1 block text-sm text-slate-200">Job requests, quotes, invoices, sign-off and documents.</span>
          </div>
          <div className="rounded-[3px] border border-white/25 bg-white/5 p-5 text-white/80">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">{icon("M3 10.5 12 3l9 7.5V21H3ZM9 21v-6h6v6")}</span>
            <b className="mt-4 flex items-center gap-2 text-lg">Letting agents <span className="rounded-full bg-brand/25 px-2 py-0.5 text-[11px] font-bold text-brand">Coming soon</span></b>
            <span className="mt-1 block text-sm text-slate-300">Find and contact the tradespeople on the list.</span>
          </div>
        </div>
      )}
      <div className="mt-8 grid w-full max-w-[760px] overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_rgba(0,0,0,.35)] md:grid-cols-[1.15fr_1fr]">
        <div className="p-6 sm:p-8">{children}</div>
        <div className="space-y-3 border-t border-slate-200 bg-mist p-6 text-[15px] text-slate-700 sm:p-8 md:border-l md:border-t-0">{side}</div>
      </div>
      <p className="mt-auto pt-10 text-sm text-slate-300">
        Looking for a tradesperson? <a href={SITE_URL} className="font-bold text-white">Traderverb</a> · <a href={`${SITE_URL}/privacy`} className="hover:text-white">Privacy</a> · <a href={`${SITE_URL}/terms`} className="hover:text-white">Terms</a>
      </p>
    </div>
  );
}
