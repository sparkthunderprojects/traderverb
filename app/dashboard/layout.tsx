import { headers } from "next/headers";
import Link from "next/link";
import { TRADERS_HOST } from "@/lib/site";

const TABS = [["/dashboard", "Jobs"], ["/dashboard/agent-jobs", "Agents' jobs"], ["/dashboard/profile", "Profile and photos"], ["/dashboard/quotes", "Quotes and invoices"], ["/dashboard/documents", "Documents"], ["/dashboard/tools", "Services and tools"], ["/dashboard/promote", "Promote"], ["/dashboard/billing", "Plan and billing"], ["/dashboard/team", "Team"]];

export default async function Layout({ children }: { children: React.ReactNode }) {
  // On the traders address these links are the header menu, so they are not repeated here.
  const onTraders = (await headers()).get("host") === TRADERS_HOST;
  return (
    <div className="wrap max-w-3xl space-y-6 py-8">
      {!onTraders && (
        <nav aria-label="Dashboard" className="flex gap-2 overflow-x-auto pb-1 text-sm">
          {TABS.map(([h, l]) => <Link key={h} href={h} className="btn-alt !px-4 !py-2 whitespace-nowrap">{l}</Link>)}
        </nav>
      )}
      {children}
    </div>
  );
}
