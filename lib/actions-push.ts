"use server";
import { requireUser } from "./supabase";

export async function savePush(endpoint: string, p256dh: string, auth: string): Promise<{ error?: string }> {
  const { sb } = await requireUser("/dashboard/tools");
  const { error } = await sb.rpc("push_subscribe", { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth });
  return error ? { error: error.message.length < 140 ? error.message : "Could not turn alerts on." } : {};
}
export async function removePush(endpoint: string) {
  const { sb } = await requireUser("/dashboard/tools");
  await sb.rpc("push_unsubscribe", { p_endpoint: endpoint });
}
export async function hasPush(endpoint: string) {
  const { sb } = await requireUser("/dashboard/tools");
  const { data } = await sb.rpc("push_has_endpoint", { p_endpoint: endpoint });
  return data === true;
}
