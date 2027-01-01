import type { Metadata } from "next";
import { TradeCard } from "@/components/Cards";
import { TRADES } from "@/lib/trades";

export const metadata: Metadata = {
  title: "All trades", description: "Browse every trade on Traderverb, from plumbers and electricians to tree surgeons and removal firms.",
  alternates: { canonical: "/trades" },
};
export default function Page() {
  return (
    <div className="wrap py-10">
      <h1 className="mb-6 text-3xl">All trades</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{TRADES.map((t) => <TradeCard key={t.slug} trade={t} />)}</div>
    </div>
  );
}
