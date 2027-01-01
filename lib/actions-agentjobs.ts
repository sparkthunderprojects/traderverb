"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { toPence } from "./money";
import { requireUser } from "./supabase";
import { field } from "./util";

/** A Contractor-profile trader applies to (or updates their application for) a job an agent posted. */
export async function applyToJob(_: FormState, f: FormData): Promise<FormState> {
  const { sb } = await requireUser("/dashboard/agent-jobs");
  const message = field(f, "message");
  if (message.length < 3 || message.length > 1000) return { error: "Write a short message to the agent, up to 1,000 characters." };
  const priceText = field(f, "price");
  const price = priceText ? toPence(priceText) : null;
  if (priceText && price === null) return { error: "Enter the price as a number, for example 85 or 85.50, or leave it blank." };
  const { error } = await sb.rpc("trader_apply", { p_job: field(f, "job"), p_message: message, p_price_pence: price });
  if (error) return { error: error.message.length < 140 ? error.message : "Could not send your application. Try again." };
  revalidatePath("/dashboard/agent-jobs");
  return { ok: "Application sent. The agent will contact you directly if they choose you." };
}
