"use client";
import { useState } from "react";
import { ActionForm } from "./Forms";
import { Area, Field } from "./Field";
import { saveQuote } from "@/lib/actions-trader";
import { money, toPence, totals } from "@/lib/money";
import type { Quote } from "@/lib/types";

type Row = { key: number; d: string; q: string; p: string };

export function QuoteForm({ quote, lead, customer = "", kind }: { quote?: Quote; lead?: string; customer?: string; kind: "quote" | "invoice" }) {
  const [rows, setRows] = useState<Row[]>(quote?.items.map((i, n) => ({ key: n, d: i.d, q: String(i.q), p: (i.p / 100).toFixed(2) })) ?? [{ key: 0, d: "", q: "1", p: "" }]);
  const [vat, setVat] = useState(quote?.vat_rate ?? 0);
  const set = (key: number, field: "d" | "q" | "p", value: string) => setRows((r) => r.map((x) => (x.key === key ? { ...x, [field]: value } : x)));
  const sum = totals(rows.map((r) => ({ d: r.d, q: Number(r.q) || 0, p: toPence(r.p) ?? 0 })), vat);
  return (
    <ActionForm action={saveQuote} submit={`Save ${kind}`} keep>
      <input type="hidden" name="id" value={quote?.id ?? ""} />
      <input type="hidden" name="lead" value={lead ?? ""} />
      <input type="hidden" name="kind" value={kind} />
      <Field label="Customer name" name="customer_name" defaultValue={quote?.customer_name ?? customer} required minLength={2} maxLength={100} />
      <fieldset className="space-y-2">
        <legend className="label">Lines</legend>
        {rows.map((r) => (
          <div key={r.key} className="grid grid-cols-[1fr_4rem_6rem] gap-2">
            <input name="d" aria-label="Description" placeholder="Description" className="input !px-3" value={r.d} maxLength={200} onChange={(e) => set(r.key, "d", e.target.value)} />
            <input name="q" aria-label="Quantity" inputMode="decimal" className="input !px-3" value={r.q} onChange={(e) => set(r.key, "q", e.target.value)} />
            <input name="p" aria-label="Unit price in pounds" placeholder="£ each" inputMode="decimal" className="input !px-3" value={r.p} onChange={(e) => set(r.key, "p", e.target.value)} />
          </div>
        ))}
        {rows.length < 30 && <button type="button" className="btn-alt text-sm" onClick={() => setRows((r) => [...r, { key: Math.max(...r.map((x) => x.key)) + 1, d: "", q: "1", p: "" }])}>Add a line</button>}
      </fieldset>
      <label className="block"><span className="label">VAT</span>
        <select name="vat_rate" className="input" value={vat} onChange={(e) => setVat(Number(e.target.value))}><option value={0}>No VAT</option><option value={20}>20%</option></select>
      </label>
      <p className="font-semibold">Total {money(sum.gross)}{vat > 0 && ` (including VAT ${money(sum.tax)})`}</p>
      <Field label={kind === "invoice" ? "Due date" : "Valid until"} name="due_date" type="date" defaultValue={quote?.due_date ?? ""} />
      <Area label="Notes, terms or bank details" name="notes" defaultValue={quote?.notes} maxLength={2000} rows={3} />
    </ActionForm>
  );
}
