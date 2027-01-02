"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { nextDays, toPence } from "./money";
import { requireAdmin, requireUser } from "./supabase";
import type { Item } from "./types";
import { field } from "./util";

const DOCS = "traderverb-docs";
const FAIL = { error: "Could not save. Check each field and try again." };
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

async function me() {
  const { sb, user } = await requireUser("/dashboard");
  const { data: id } = await sb.rpc("my_trader");
  if (!id) redirect("/dashboard/profile");
  return { sb, id: id as string };
}

const SCHEMES = ["pli", "gas_safe", "niceic", "napit", "other"];

export async function uploadDoc(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const file = f.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a file." };
  if (!EXT[file.type] || file.size > 3_000_000) return { error: "Use a PDF, JPG or PNG under 3 MB." };
  const path = `${id}/${crypto.randomUUID()}.${EXT[file.type]}`;
  const up = await sb.storage.from(DOCS).upload(path, file, { contentType: file.type });
  if (up.error) return FAIL;
  const { error } = await sb.from("trader_documents").insert({ trader_id: id, kind: field(f, "kind"), label: field(f, "label"), path, expires_on: field(f, "expires_on") || null, scheme: SCHEMES.includes(field(f, "scheme")) ? field(f, "scheme") : null, reference: field(f, "reference").trim() || null });
  if (error) { await sb.storage.from(DOCS).remove([path]); return FAIL; }
  revalidatePath("/dashboard/documents");
  return { ok: "Uploaded. We will check it." };
}

export async function removeDoc(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  const { data } = await sb.from("trader_documents").delete().eq("id", field(f, "id")).select("path").maybeSingle();
  if (data) await sb.storage.from(DOCS).remove([data.path]);
  revalidatePath("/dashboard/documents");
}

export async function reviewDoc(f: FormData) {
  const { sb } = await requireAdmin();
  await sb.from("trader_documents").update({ status: field(f, "status") }).eq("id", field(f, "id"));
  revalidatePath("/admin");
}

export async function saveQuote(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const desc = f.getAll("d").map(String), qty = f.getAll("q").map(String), price = f.getAll("p").map(String);
  const items: Item[] = [];
  for (let i = 0; i < desc.length; i++) {
    if (!desc[i].trim() && !price[i].trim()) continue;
    const q = Number(qty[i] || 1), p = toPence(price[i]);
    if (!desc[i].trim() || p === null || !(q > 0 && q <= 100000)) return { error: `Check line ${i + 1}: it needs a description, quantity and price.` };
    items.push({ d: desc[i].trim().slice(0, 200), q, p });
  }
  if (!items.length) return { error: "Add at least one line." };
  const row = {
    customer_name: field(f, "customer_name"), items, vat_rate: Number(field(f, "vat_rate")) === 20 ? 20 : 0,
    notes: field(f, "notes"), due_date: field(f, "due_date") || null,
  };
  const existing = field(f, "id");
  const { error } = existing
    ? await sb.from("quotes").update(row).eq("id", existing)
    : await sb.from("quotes").insert({ ...row, trader_id: id, kind: field(f, "kind") === "invoice" ? "invoice" : "quote", lead_id: field(f, "lead") || null });
  if (error) return FAIL;
  revalidatePath("/dashboard/quotes");
  redirect("/dashboard/quotes");
}

export async function setQuoteStatus(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  await sb.from("quotes").update({ status: field(f, "status") }).eq("id", field(f, "id"));
  revalidatePath("/dashboard/quotes");
}

export async function toInvoice(f: FormData) {
  const { sb, id } = await me();
  const { data: q } = await sb.from("quotes").select("lead_id, customer_name, items, vat_rate, notes").eq("id", field(f, "id")).maybeSingle();
  if (q) await sb.from("quotes").insert({ ...q, trader_id: id, kind: "invoice", due_date: nextDays(15)[14] });
  revalidatePath("/dashboard/quotes");
}

export async function deleteQuote(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  await sb.from("quotes").delete().eq("id", field(f, "id")).eq("status", "draft");
  revalidatePath("/dashboard/quotes");
}

export async function respondQuote(f: FormData) {
  const { db } = await import("./supabase");
  const sb = await db();
  const token = field(f, "token");
  await sb?.rpc("respond_quote", { p_token: token, p_accept: field(f, "accept") === "yes" });
  revalidatePath(`/q/${token}`);
}

export async function addService(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const price_pence = toPence(field(f, "price"));
  if (price_pence === null || price_pence < 100) return { error: "Enter a price of at least £1." };
  const { error } = await sb.from("trader_services").insert({ trader_id: id, title: field(f, "title"), description: field(f, "description"), price_pence });
  if (error) return { error: "Could not add it. The title needs 5 characters, and the limit is 20 services." };
  revalidatePath("/dashboard/tools");
  return { ok: "Added." };
}

export async function removeService(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  await sb.from("trader_services").delete().eq("id", field(f, "id"));
  revalidatePath("/dashboard/tools");
}

export async function saveBilling(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const { error } = await sb.from("trader_billing").upsert({ trader_id: id, details: field(f, "details"), payment_link: field(f, "payment_link") || null });
  if (error) return { error: "Payment links must be an https link from Stripe, PayPal.me, SumUp, Square or GoCardless." };
  return { ok: "Saved." };
}

export async function saveBusy(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const days = nextDays(28);
  const busy = f.getAll("busy").map(String).filter((d) => days.includes(d));
  await sb.from("trader_busy").delete().eq("trader_id", id).gte("day", days[0]);
  if (busy.length) {
    const { error } = await sb.from("trader_busy").insert(busy.map((day) => ({ trader_id: id, day })));
    if (error) return FAIL;
  }
  revalidatePath("/dashboard/tools");
  return { ok: "Availability saved." };
}

/** The date the trader can take on new work. Letting agents can filter on it; it stops showing a week after it passes. */
export async function saveStart(_: FormState, f: FormData): Promise<FormState> {
  const { sb, id } = await me();
  const d = field(f, "available_from");
  if (d) {
    const days = nextDays(61);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < days[0] || d > days[60]) return { error: "Choose a date from today to two months ahead, or clear it." };
  }
  const { error } = await sb.from("traders").update({ available_from: d || null }).eq("id", id);
  if (error) return FAIL;
  revalidatePath("/dashboard/tools");
  return { ok: d ? "Saved. Letting agents can now see you can start from that date." : "Cleared." };
}

export async function setPlan(f: FormData) {
  const { sb } = await requireAdmin();
  // Plan columns are not writable through the ordinary profile form; the database trigger allows admins only.
  await sb.from("traders").update({ plan: field(f, "plan"), featured_until: field(f, "featured_until") || null }).eq("id", field(f, "id"));
  revalidatePath("/admin");
}

export async function savePlan(f: FormData) {
  const { sb } = await requireAdmin();
  const price = field(f, "price"), jobs = field(f, "jobs");
  await sb.from("plans").update({
    price_pence: price ? toPence(price) : null,
    monthly_jobs: /^\d{1,4}$/.test(jobs) ? Number(jobs) : null,
    blurb: field(f, "blurb").slice(0, 300),
  }).eq("id", field(f, "id"));
  revalidatePath("/admin");
  revalidatePath("/plans");
}
