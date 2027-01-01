import type { Metadata } from "next";
import Link from "next/link";
import { deleteQuote, setQuoteStatus, toInvoice } from "@/lib/actions-trader";
import { myListing } from "@/lib/me";
import { money, totals } from "@/lib/money";
import { SITE_URL } from "@/lib/site";
import type { Quote } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Quotes and invoices", robots: { index: false } };

export default async function Page() {
  const { sb, t } = await myListing("/dashboard/quotes");
  const { data } = await sb.from("quotes").select("*").eq("trader_id", t.id).order("created_at", { ascending: false }).limit(100);
  const quotes = (data ?? []) as Quote[];
  const hidden = (id: string) => <input type="hidden" name="id" value={id} />;
  return (
    <>
      <h1 className="text-3xl">Quotes and invoices</h1>
      <div className="flex gap-2"><Link href="/dashboard/quotes/edit" className="btn">New quote</Link><Link href="/dashboard/quotes/edit?kind=invoice" className="btn-alt">New invoice</Link></div>
      {t.status !== "approved" && <p className="card">Customers can open your quotes once your profile is approved.</p>}
      {quotes.map((q) => (
        <article key={q.id} className="card space-y-2">
          <h2 className="text-base">{q.kind === "quote" ? "Quote" : "Invoice"} {q.number} · {q.customer_name}</h2>
          <p className="text-sm text-slate-500">{money(totals(q.items, q.vat_rate).gross)} · {q.status} · {fmtDate(q.created_at)}</p>
          {q.status !== "draft" && <p className="break-all text-sm">Share this link: <a className="underline" href={`/q/${q.token}`}>{`${SITE_URL}/q/${q.token}`}</a></p>}
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`/q/${q.token}`} className="btn-alt">View or print</Link>
            {(q.status === "draft" || q.status === "sent") && <Link href={`/dashboard/quotes/edit?id=${q.id}`} className="btn-alt">Edit</Link>}
            {q.status === "draft" && <form action={setQuoteStatus}>{hidden(q.id)}<button name="status" value="sent" className="btn">Mark as sent</button></form>}
            {q.status === "draft" && <form action={deleteQuote}>{hidden(q.id)}<button className="btn-alt">Delete draft</button></form>}
            {q.kind === "quote" && q.status === "accepted" && <form action={toInvoice}>{hidden(q.id)}<button className="btn">Make invoice</button></form>}
            {q.kind === "invoice" && q.status === "sent" && <form action={setQuoteStatus}>{hidden(q.id)}<button name="status" value="paid" className="btn">Mark as paid</button></form>}
          </div>
        </article>
      ))}
      {!quotes.length && <p>Nothing yet.</p>}
    </>
  );
}
