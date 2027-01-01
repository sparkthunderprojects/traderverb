import Link from "next/link";
import type { TradeInfo } from "@/lib/trades";
import { tradeName } from "@/lib/trades";
import type { Trader } from "@/lib/types";

export function TradeCard({ trade }: { trade: TradeInfo }) {
  return (
    <Link href={`/trades/${trade.slug}`} className="card block transition hover:border-brand hover:shadow-md">
      <span className="text-3xl" aria-hidden="true">{trade.icon}</span>
      <h3 className="mt-2">{trade.name}</h3>
      <p className="text-sm text-slate-600">{trade.blurb}</p>
    </Link>
  );
}

export function Rating({ rating, count }: { rating: number | null; count: number }) {
  if (!count || rating === null) return <span className="text-sm text-slate-500">No reviews yet</span>;
  return (
    <span className="text-sm"><span className="text-brand" aria-hidden="true">★ </span><strong>{rating.toFixed(1)}</strong> out of 5 · {count} review{count === 1 ? "" : "s"}</span>
  );
}

export function Badges({ t }: { t: Trader }) {
  const list = [t.checked_id && "ID checked", t.checked_insurance && "Insurance checked", t.checked_address && "Address checked"].filter(Boolean);
  return (
    <ul className="flex flex-wrap gap-2">
      {list.map((b) => <li key={String(b)} className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">✓ {b}</li>)}
    </ul>
  );
}

export function TraderCard({ t }: { t: Trader }) {
  return (
    <article className="card space-y-2">
      {t.featured && <p className="text-xs font-bold uppercase tracking-wide text-brand-dark">Featured · paid placement</p>}
      <h3 className="text-lg"><Link href={`/traders/${t.slug}`} className="hover:underline">{t.business_name}</Link></h3>
      <p className="text-sm text-slate-600">{t.trade_slugs.slice(0, 4).map(tradeName).join(", ")}{t.trade_slugs.length > 4 && ` and ${t.trade_slugs.length - 4} more`}{t.town && ` · ${t.town}`}</p>
      <Rating rating={t.rating} count={t.review_count} />
      <Badges t={t} />
      <p className="line-clamp-2 text-sm">{t.description}</p>
      <Link href={`/traders/${t.slug}`} className="btn-alt">View profile</Link>
    </article>
  );
}
