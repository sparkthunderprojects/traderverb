import { TRADES } from "@/lib/trades";

export function SearchBar({ trade = "", postcode = "" }: { trade?: string; postcode?: string }) {
  return (
    <form action="/search" className="grid gap-3 rounded-3xl bg-white p-3 shadow-xl sm:grid-cols-[1.4fr_1fr_auto]">
      <select name="trade" defaultValue={trade} required aria-label="Trade" className="input">
        <option value="" disabled>What do you need?</option>
        {TRADES.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
      </select>
      <input name="postcode" defaultValue={postcode} placeholder="Your postcode" aria-label="Postcode" required maxLength={10} className="input" />
      <button className="btn">Search</button>
    </form>
  );
}
