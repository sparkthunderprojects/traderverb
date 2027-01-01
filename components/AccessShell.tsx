import Image from "next/image";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";

/** The full-page sign-in screen for the traders address, laid out like Homeverb 360's. */
export function AccessShell({ title, subtitle, side, children }: { title: string; subtitle: string; side: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="acc flex min-h-screen flex-col items-center px-4 pb-8 pt-10 sm:px-10 sm:pt-12">
      <Link href="/dashboard" className="flex items-center" aria-label="Traderverb Connect">
        <Image src="/logo-light.png" alt="Traderverb" width={214} height={36} priority unoptimized className="h-9 w-auto sm:h-10" />
        <span className="ml-3 rounded-[6px] border-[1.5px] border-white px-2.5 py-px text-sm font-bold text-white">Connect</span>
      </Link>
      <h1 className="mt-9 text-4xl font-extrabold !text-white sm:text-[44px]">{title}</h1>
      <p className="mt-3 text-center text-[17px] text-slate-200">{subtitle}</p>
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
