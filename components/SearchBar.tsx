import { TradeInput } from "./Field";

export function SearchBar({ trade = "", postcode = "" }: { trade?: string; postcode?: string }) {
  return (
    <form action="/search" className="grid gap-3 rounded-3xl bg-white p-3 shadow-xl sm:grid-cols-[1.4fr_1fr_auto]">
      <TradeInput defaultValue={trade} />
      <input name="postcode" defaultValue={postcode} placeholder="Your postcode" aria-label="Postcode" required maxLength={10} className="input" />
      <button className="btn">Search</button>
    </form>
  );
}
