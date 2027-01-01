import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/PrintButton";
import { respondQuote } from "@/lib/actions-trader";
import { money, totals } from "@/lib/money";
import { db } from "@/lib/supabase";
import type { Item } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Quote or invoice", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Doc = { kind: string; number: number; customer_name: string; items: Item[]; vat_rate: number; notes: string; due_date: string | null; status: string; created_at: string; business_name: string; town: string; phone: string; details: string; payment_link: string | null };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sb = /^[0-9a-f-]{36}$/.test(token) ? await db() : null;
  const doc = sb ? ((await sb.rpc("get_quote", { p_token: token })).data as Doc | null) : null;
  if (!doc) notFound();
  const sum = totals(doc.items, doc.vat_rate);
  const label = doc.kind === "quote" ? "Quote" : "Invoice";
  return (
    <div className="wrap max-w-2xl space-y-5 py-8">
      <header>
        <h1 className="text-3xl">{label} {doc.number}</h1>
        <p className="font-semibold">{doc.business_name}{doc.town && `, ${doc.town}`} · {doc.phone}</p>
        {doc.details && <p className="whitespace-pre-line text-sm">{doc.details}</p>}
        <p className="text-sm text-slate-500">For {doc.customer_name} · {fmtDate(doc.created_at)}{doc.due_date && ` · ${doc.kind === "quote" ? "valid until" : "due"} ${fmtDate(doc.due_date)}`} · {doc.status}</p>
      </header>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b-2 border-navy"><th className="py-2">Description</th><th>Qty</th><th>Each</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{doc.items.map((i, n) => <tr key={n} className="border-b border-slate-200"><td className="py-2">{i.d}</td><td>{i.q}</td><td>{money(i.p)}</td><td className="text-right">{money(Math.round(i.q * i.p))}</td></tr>)}</tbody>
      </table>
      <div className="text-right">
        {doc.vat_rate > 0 && <p>Subtotal {money(sum.net)}<br />VAT {doc.vat_rate}% {money(sum.tax)}</p>}
        <p className="text-xl font-bold">Total {money(sum.gross)}</p>
      </div>
      {doc.notes && <p className="whitespace-pre-line">{doc.notes}</p>}
      <div className="flex flex-wrap gap-2 print:hidden">
        {doc.kind === "quote" && doc.status === "sent" && (
          <form action={respondQuote} className="flex gap-2">
            <input type="hidden" name="token" value={token} />
            <button name="accept" value="yes" className="btn">Accept quote</button>
            <button name="accept" value="no" className="btn-alt">Decline</button>
          </form>
        )}
        {doc.kind === "invoice" && doc.status === "sent" && doc.payment_link && <a href={doc.payment_link} rel="nofollow noopener" target="_blank" className="btn">Pay {doc.business_name}</a>}
        <PrintButton />
      </div>
      <p className="text-xs text-slate-500">This {label.toLowerCase()} is from {doc.business_name}. Any payment goes directly to them. Traderverb does not take or hold payments.</p>
    </div>
  );
}
