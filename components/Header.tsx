import Image from "next/image";
import Link from "next/link";
import { currentUser } from "@/lib/supabase";
import { ConnectBadge } from "@/components/ConnectBadge";

const NAV = [["/trades", "All trades"], ["/how-it-works", "How it works"], ["/connect", "Traderverb Connect"], ["/join", "Join as a trader"]];

export async function Header() {
  const user = await currentUser();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="wrap flex flex-wrap items-center gap-x-2 gap-y-2 py-3 sm:gap-x-6">
        <Link href="/" className="mr-auto flex items-center"><Image src="/logo.png" alt="Traderverb home" width={214} height={36} priority unoptimized className="h-6 w-auto sm:h-9" /><ConnectBadge /></Link>
        <nav aria-label="Main" className="order-3 flex w-full gap-5 text-sm font-semibold text-navy md:order-none md:w-auto">
          {NAV.map(([h, l]) => <Link key={h} href={h} className="hover:text-brand-dark">{l}</Link>)}
        </nav>
        <div className="hdr-actions flex items-center gap-2 sm:gap-6">
          <Link href={user ? "/account" : "/login"} className="btn-alt !px-4 !py-2 text-sm">{user ? "My account" : "Log in"}</Link>
          <Link href="/post-a-job" className="btn !px-4 !py-2 text-sm">Post a job</Link>
        </div>
      </div>
    </header>
  );
}
