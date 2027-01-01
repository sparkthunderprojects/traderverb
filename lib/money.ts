import type { Item } from "./types";

export const money = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
/** "85", "85.5" or "£1,200.00" to pence. Returns null when it is not an amount. */
export function toPence(s: string) {
  const clean = s.replace(/[£,\s]/g, "");
  return /^\d{1,7}(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}
export function totals(items: Item[], vat: number) {
  const net = items.reduce((sum, i) => sum + Math.round(i.q * i.p), 0);
  const tax = Math.round((net * vat) / 100);
  return { net, tax, gross: net + tax };
}
export const fmtDateTime = (d: string) => new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
/** The next n calendar days in the UK, as YYYY-MM-DD. */
export function nextDays(n: number) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  const start = Date.parse(`${today}T12:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10));
}
export const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
/** A datetime-local value typed in UK time, as an ISO instant. */
export function ukToIso(local: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const asUtc = new Date(`${local}:00Z`);
  const shown = new Date(asUtc.toLocaleString("en-US", { timeZone: "Europe/London" }) + " UTC");
  return new Date(asUtc.getTime() - (shown.getTime() - asUtc.getTime())).toISOString();
}
export const isoToUk = (iso: string) => new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/London" }).slice(0, 16).replace(" ", "T");
