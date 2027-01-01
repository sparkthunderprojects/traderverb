"use client";
import { useState } from "react";
import { money, toPence } from "@/lib/money";

export function Calculator() {
  const [v, set] = useState({ days: "2", people: "1", rate: "250", materials: "0", vat: "0" });
  const labour = Math.round((Number(v.days) || 0) * (Number(v.people) || 0) * (toPence(v.rate) ?? 0));
  const net = labour + (toPence(v.materials) ?? 0);
  const total = net + Math.round((net * Number(v.vat)) / 100);
  const input = (k: "days" | "people" | "rate" | "materials", label: string) => (
    <label className="block"><span className="label">{label}</span><input className="input" inputMode="decimal" value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></label>
  );
  return (
    <div className="card space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {input("days", "Days of work")}{input("people", "People on the job")}{input("rate", "Day rate per person (£)")}{input("materials", "Materials (£)")}
      </div>
      <label className="block"><span className="label">VAT</span><select className="input" value={v.vat} onChange={(e) => set({ ...v, vat: e.target.value })}><option value="0">Not VAT registered</option><option value="20">Add 20%</option></select></label>
      <p className="text-2xl font-bold text-navy" aria-live="polite">Estimate {money(total)}</p>
      <p className="text-sm">Labour {money(labour)}. A rough guide only: get written quotes before you decide.</p>
    </div>
  );
}
