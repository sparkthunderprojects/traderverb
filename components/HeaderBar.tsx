"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/lib/actions";
import { SITE_URL, TRADERS_URL } from "@/lib/site";

const NAV = [["/trades", "All trades"], ["/how-it-works", "How it works"], ["/connect", "Traderverb Connect"], ["/join", "Join as a trader"]];
// On Traderverb Connect pages the menu only holds Connect links, as Homeverb 360 does for 360.
const CONNECT_NAV = [["/connect/features", "Features"], ["/connect#costs", "Plans"], ["/connect/homeverb", "Homeverb"], ["/connect#start", "How to start"]];
// On the traders address the menu is the trader area itself.
const DASH_NAV = [["/dashboard", "Jobs"], ["/dashboard/agent-jobs", "Agents' jobs"], ["/dashboard/profile", "Profile and photos"], ["/dashboard/quotes", "Quotes and invoices"], ["/dashboard/documents", "Documents"], ["/dashboard/tools", "Services and tools"], ["/dashboard/promote", "Promote"], ["/dashboard/billing", "Plan and billing"], ["/dashboard/team", "Team"]];
const PUBLIC_NAV = [[`${SITE_URL}/connect/features`, "Features"], [`${SITE_URL}/connect#costs`, "Plans"], [`${SITE_URL}/connect/homeverb`, "Homeverb"]];

const badge = <span className="ml-1.5 inline-flex items-center rounded-[7px] border-[1.5px] border-navy px-1.5 py-px text-[11px] font-bold leading-tight text-navy sm:ml-2.5 sm:px-2 sm:text-sm">Connect</span>;

export function HeaderBar({ loggedIn, traders }: { loggedIn: boolean; traders: boolean }) {
  const path = usePathname() ?? "";
  const connect = path === "/connect" || path.startsWith("/connect/");
  const nav = traders ? (loggedIn ? DASH_NAV : PUBLIC_NAV) : connect ? CONNECT_NAV : NAV;
  const logIn = connect && !traders ? `${TRADERS_URL}/login?next=/dashboard` : "/login";
  return (
    <header className="border-b border-slate-200 bg-white">
      {traders && <span className="traders-area hidden" />}
      <div className="wrap flex flex-wrap items-center gap-x-2 gap-y-2 py-3 sm:gap-x-6">
        <Link href={traders ? "/dashboard" : connect ? "/connect" : "/"} className="mr-auto flex items-center">
          <Image src="/logo.png" alt="Traderverb home" width={214} height={36} priority unoptimized className="h-6 w-auto sm:h-9" />
          {(connect || traders) && badge}
        </Link>
        <nav aria-label={traders ? "Trader area" : connect ? "Traderverb Connect" : "Main"} className="order-3 flex w-full gap-5 overflow-x-auto whitespace-nowrap text-sm font-semibold text-navy md:order-none md:w-auto">
          {nav.map(([h, l]) => h.startsWith("http") ? <a key={h} href={h} className="hover:text-brand-dark">{l}</a> : <Link key={h} href={h} className="hover:text-brand-dark">{l}</Link>)}
        </nav>
        <div className="hdr-actions flex items-center gap-2 sm:gap-6">
          {traders ? (
            loggedIn
              ? <form action={signOut}><button className="btn-alt !px-4 !py-2 text-sm">Log out</button></form>
              : <><Link href="/login?next=/dashboard" className="btn-alt !px-4 !py-2 text-sm">Log in</Link><Link href="/signup?next=/dashboard" className="btn !px-4 !py-2 text-sm">Join Traderverb</Link></>
          ) : (
            <>
              <Link href={loggedIn ? "/account" : logIn} className="btn-alt !px-4 !py-2 text-sm">{loggedIn ? "My account" : "Log in"}</Link>
              {connect ? <Link href="/join" className="btn !px-4 !py-2 text-sm">Join Traderverb</Link> : <Link href="/post-a-job" className="btn !px-4 !py-2 text-sm">Post a job</Link>}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
