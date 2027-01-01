import Link from "next/link";

const TABS = [["/dashboard", "Jobs"], ["/dashboard/profile", "Profile and photos"], ["/dashboard/quotes", "Quotes and invoices"], ["/dashboard/documents", "Documents"], ["/dashboard/tools", "Services and tools"]];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap max-w-3xl space-y-6 py-8">
      <nav aria-label="Dashboard" className="flex gap-2 overflow-x-auto pb-1 text-sm">
        {TABS.map(([h, l]) => <Link key={h} href={h} className="btn-alt !px-4 !py-2 whitespace-nowrap">{l}</Link>)}
      </nav>
      {children}
    </div>
  );
}
