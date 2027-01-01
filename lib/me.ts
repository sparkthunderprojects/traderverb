import { redirect } from "next/navigation";
import { requireUser } from "./supabase";
import type { Trader } from "./types";

/** The signed-in trader's own listing. Sends people without one to create it. */
export async function myListing(next: string) {
  const { sb, user } = await requireUser(next);
  const { data } = await sb.from("trader_listings").select("*").eq("owner_id", user.id).maybeSingle();
  if (!data) redirect("/dashboard/profile");
  return { sb, user, t: data as Trader };
}
