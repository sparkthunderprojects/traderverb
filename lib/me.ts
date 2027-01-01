import { redirect } from "next/navigation";
import { requireUser } from "./supabase";
import type { Trader } from "./types";

/** The signed-in trader's own listing. Sends people without one to create it. */
export async function myListing(next: string) {
  const { sb, user } = await requireUser(next);
  const { data: id } = await sb.rpc("my_trader");
  const { data } = id ? await sb.from("trader_listings").select("*").eq("id", id).maybeSingle() : { data: null };
  if (!data) redirect("/dashboard/profile");
  const owner = (data as Trader).owner_id === user.id;
  return { sb, user, t: data as Trader, owner };
}
