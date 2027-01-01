import Image from "next/image";
import Link from "next/link";
import { TRADERS_URL } from "@/lib/site";
import { POPULAR, tradeBySlug } from "@/lib/trades";

export function Footer() {
  const col = (title: string, links: string[][]) => (
    <div>
      <p className="mb-2 font-bold">{title}</p>
      <ul className="space-y-1 text-sm text-slate-300">{links.map(([h, l]) => <li key={h}><Link href={h} className="hover:text-white">{l}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="mt-16 bg-navy py-10 text-white">
      <div className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/logo-light.png" alt="Traderverb" width={214} height={36} unoptimized className="h-8 w-auto" />
          <p className="mt-3 text-sm text-slate-300">Find local tradespeople, compare profiles and request quotes.</p>
        </div>
        {col("Popular trades", [...POPULAR.slice(0, 6).map((s) => [`/trades/${s}`, tradeBySlug(s)!.name]), ["/trades", "All trades"]])}
        {col("Traders", [["/connect", "Traderverb Connect"], ["/join", "Join Traderverb"], ["/plans", "Plans"], [`${TRADERS_URL}/login?next=/dashboard`, "Trader log in"]])}
        {col("Company", [["/about", "About"], ["/how-it-works", "How it works"], ["/costs", "Cost guide"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]])}
      </div>
      <p className="wrap mt-8 text-xs text-slate-400">© {new Date().getFullYear()} Traderverb</p>
    </footer>
  );
}
