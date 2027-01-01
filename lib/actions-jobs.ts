"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { ukToIso } from "./money";
import { requireUser } from "./supabase";
import { field } from "./util";

export async function respond(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  const { data, error } = await sb.rpc("respond_to_lead", { p_lead: field(f, "lead"), p_accept: field(f, "accept") === "yes" });
  revalidatePath("/dashboard");
  const result = error ? "failed" : String(data);
  if (result !== "ok") redirect(`/dashboard?problem=${result}`);
}

export async function updateJob(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  const lead = field(f, "lead"), trader = field(f, "trader");
  await sb.rpc("update_response", { p_lead: lead, p_stage: field(f, "stage"), p_visit: ukToIso(field(f, "visit")) });
  await sb.from("response_notes").upsert({ lead_id: lead, trader_id: trader, body: field(f, "notes").slice(0, 2000) });
  revalidatePath("/dashboard");
}

export async function sendMessage(_: FormState, f: FormData): Promise<FormState> {
  const { sb } = await requireUser("/account");
  const lead = field(f, "lead"), trader = field(f, "trader"), body = field(f, "body");
  if (!body) return { error: "Write a message first." };
  const { error } = await sb.rpc("send_message", { p_lead: lead, p_trader: trader, p_body: body.slice(0, 2000) });
  if (error) return { error: "That message could not be sent." };
  revalidatePath(`/messages/${lead}/${trader}`);
  return { ok: "Sent." };
}
