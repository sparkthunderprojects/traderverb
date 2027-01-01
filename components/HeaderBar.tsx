"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [["/trades", "All trades"], ["/how-it-works", "How it works"], ["/connect", "Traderverb Connect"], ["/join", "Join as a trader"]];
// On Traderverb Connect pages the menu only holds Connect links, as Homeverb 360 does for 360.
const CONNECT_NAV = [["/connect/features", "Features"], ["/connect#costs", "Plans"], ["/connect/homeverb", "Homeverb"], ["/connect#start", "How to start"]];

export function HeaderBar({ loggedIn }: { loggedIn: boolean }) {
  const path = usePathname() ?? "";
  const connect = path === "/connect" || path.startsWith("/connect/");
  const nav = connect ? CONNECT_NAV : NAV;
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="wrap flex flex-wrap items-center gap-x-2 gap-y-2 py-3 sm:gap-x-6">
        <Link href={connect ? "/connect" : "/"} className="mr-auto flex items-center">
          <Image src="/logo.png" alt="Traderverb home" width={214} height={36} priority unoptimized className="h-6 w-auto sm:h-9" />
          {connect && <span className="ml-1.5 inline-flex items-center rounded-[7px] border-[1.5px] border-navy px-1.5 py-px text-[11px] font-bold leading-tight text-navy sm:ml-2.5 sm:px-2 sm:text-sm">Connect</span>}
        </Link>
        <nav aria-label={connect ? "Traderverb Connect" : "Main"} className="order-3 flex w-full gap-5 text-sm font-semibold text-navy md:order-none md:w-auto">
          {nav.map(([h, l]) => <Link key={h} href={h} className="hover:text-brand-dark">{l}</Link>)}
        </nav>
        <div className="hdr-actions flex items-center gap-2 sm:gap-6">
          <Link href={loggedIn ? "/account" : "/login"} className="btn-alt !px-4 !py-2 text-sm">{loggedIn ? "My account" : "Log in"}</Link>
          {connect ? <Link href="/join" className="btn !px-4 !py-2 text-sm">Join Traderverb</Link> : <Link href="/post-a-job" className="btn !px-4 !py-2 text-sm">Post a job</Link>}
        </div>
      </div>
    </header>
  );
}
