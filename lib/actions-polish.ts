"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { db, requireUser } from "./supabase";
import { field } from "./util";

async function me() {
  const { sb, user } = await requireUser("/dashboard");
  const { data: id } = await sb.rpc("my_trader");
  const { data } = id ? await sb.from("traders").select("id, slug").eq("id", id).maybeSingle() : { data: null };
  return { sb, t: data as { id: string; slug: string } | null };
}

export async function savePhoto(f: FormData) {
  const { sb, t } = await me();
  const path = field(f, "path");
  if (!t || !path.startsWith(`${t.id}/`)) return;
  const cover = field(f, "cover") === "yes";
  if (cover) await sb.from("photo_meta").update({ is_cover: false }).eq("trader_id", t.id).eq("is_cover", true);
  await sb.from("photo_meta").upsert({ path, trader_id: t.id, album: field(f, "album").slice(0, 40), ...(cover && { is_cover: true }) });
  revalidatePath("/dashboard/profile");
  revalidatePath(`/traders/${t.slug}`);
}

export async function saveSignoff(_: FormState, f: FormData): Promise<FormState> {
  const { sb, t } = await me();
  if (!t) return { error: "Create your profile first." };
  const lead_id = field(f, "lead"), work = field(f, "work");
  if (work.length < 10) return { error: "Describe the work in at least 10 characters." };
  const { data: had } = await sb.from("signoffs").select("signed_at").eq("lead_id", lead_id).eq("trader_id", t.id).maybeSingle();
  if (had?.signed_at) return { error: "This form is already signed and cannot be changed." };
  const { error } = had
    ? await sb.from("signoffs").update({ work: work.slice(0, 2000) }).eq("lead_id", lead_id).eq("trader_id", t.id)
    : await sb.from("signoffs").insert({ lead_id, trader_id: t.id, work: work.slice(0, 2000) });
  if (error) return { error: "Could not save." };
  revalidatePath(`/dashboard/signoff/${lead_id}`);
  return { ok: "Saved. Send the customer the link below." };
}

export async function signOff(_: FormState, f: FormData): Promise<FormState> {
  const sb = await db();
  const token = field(f, "token");
  if (field(f, "agree") !== "on") return { error: "Please tick the box to confirm." };
  const res = await sb?.rpc("sign_signoff", { p_token: token, p_name: field(f, "name"), p_comment: field(f, "comment") });
  if (!res || res.error) return { error: "This could not be signed. Check your name, or log in to the account that posted the job." };
  revalidatePath(`/s/${token}`);
  return { ok: "Signed. Thank you." };
}
