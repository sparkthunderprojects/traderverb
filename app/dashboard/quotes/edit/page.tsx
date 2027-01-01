import type { Metadata } from "next";
import { QuoteForm } from "@/components/QuoteForm";
import { myListing } from "@/lib/me";
import type { Quote } from "@/lib/types";

export const metadata: Metadata = { title: "Quote or invoice", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string; lead?: string; kind?: string }> }) {
  const q = await searchParams;
  const { sb, t } = await myListing("/dashboard/quotes");
  const quote = q.id ? ((await sb.from("quotes").select("*").eq("id", q.id).eq("trader_id", t.id).maybeSingle()).data as Quote | null) ?? undefined : undefined;
  const customer = q.lead ? (await sb.rpc("lead_contact", { p_lead: q.lead })).data?.[0]?.name : "";
  const kind = quote?.kind ?? (q.kind === "invoice" ? "invoice" : "quote");
  return (
    <>
      <h1 className="text-3xl">{quote ? `Edit ${kind} ${quote.number}` : `New ${kind}`}</h1>
      <div className="card"><QuoteForm quote={quote} lead={customer ? q.lead : undefined} customer={customer} kind={kind} /></div>
    </>
  );
}
