import Image from "next/image";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";

/** The full-page sign-in screen for the traders address, laid out like Homeverb 360's: the Connect orange with the tools picture at the bottom right. */
export function AccessShell({ title, subtitle, side, children }: { title: string; subtitle: string; side: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="acc relative flex min-h-screen flex-col items-center overflow-hidden px-4 pb-8 pt-10 sm:px-10 sm:pt-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/traders-banner.webp" alt="" width={1400} height={983} aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-24 hidden w-[min(62vw,980px)] max-w-none lg:block" />
      <Link href="/dashboard" className="relative flex items-center" aria-label="Traderverb Connect">
        <Image src="/logo-navy.png" alt="Traderverb" width={214} height={36} priority unoptimized className="h-9 w-auto sm:h-10" />
        <span className="ml-3 rounded-[6px] border-[1.5px] border-navy px-2.5 py-px text-sm font-bold text-navy">Connect</span>
      </Link>
      <h1 className="relative mt-9 text-4xl font-extrabold sm:text-[44px]">{title}</h1>
      <p className="relative mt-3 text-center text-[17px] text-[#0b1d3f]">{subtitle}</p>
      <div className="acc-panel relative z-10 mt-8 grid w-full max-w-[760px] overflow-hidden rounded-3xl md:grid-cols-[1.15fr_1fr]">
        <div className="p-6 sm:p-8">{children}</div>
        <div className="space-y-3 border-t border-navy/15 p-6 text-[15px] text-[#0b1d3f] sm:p-8 md:border-l md:border-t-0 md:py-10">{side}</div>
      </div>
      <p className="relative z-10 mt-auto rounded-full bg-[#fc8c38] px-4 py-1.5 text-sm text-[#0b1d3f]">
        Looking for a tradesperson? <a href={SITE_URL} className="font-bold text-navy">Traderverb</a> · <a href={`${SITE_URL}/privacy`} className="hover:underline">Privacy</a> · <a href={`${SITE_URL}/terms`} className="hover:underline">Terms</a>
      </p>
    </div>
  );
}
