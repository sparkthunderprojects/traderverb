"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { GALLERY, GALLERY_MAX, JOBS, JOB_MAX, photoFiles } from "./photos";
import { AUTH_ORIGIN } from "./site";
import { db, requireAdmin, requireUser } from "./supabase";
import { findTrade, optionBySlug } from "./trades";
import { field, outcode, parseCoverage, safeNext, slugify } from "./util";

const OFFLINE = { error: "This site is not connected to its database yet." };

export async function sendLead(_: FormState, f: FormData): Promise<FormState> {
  const done = { ok: "Sent. The trader can now see your request and contact you." };
  if (field(f, "company_url")) return done; // bot
  const sb = await db();
  if (!sb) return OFFLINE;
  const traderId = field(f, "trader_id") || null;
  const trade = findTrade(field(f, "trade"));
  const oc = outcode(field(f, "postcode"));
  if (!trade) return { error: "Pick a trade or job type from the suggestions." };
  if (!oc) return { error: "Enter a valid UK postcode." };
  if (field(f, "consent") !== "on") return { error: "Please tick the consent box." };
  const { data: auth } = await sb.auth.getUser();
  // The id is made here because signed-out customers cannot read their job back.
  const id = crypto.randomUUID();
  const lead = {
    id, trader_id: traderId, customer_id: auth.user?.id ?? null, trade_slug: trade.slug, outcode: oc,
    title: field(f, "title"), details: field(f, "details"), name: field(f, "name"),
    service_id: field(f, "service_id") || null, preferred_date: field(f, "preferred_date") || null,
    email: field(f, "email"), phone: field(f, "phone"),
  };
  const { error } = await sb.from("leads").insert(lead);
  if (error) return { error: "That could not be sent. Check each field and try again." };
  const uploads = await Promise.all(photoFiles(f, JOB_MAX).map((file, i) =>
    sb.storage.from(JOBS).upload(`${id}/${i + 1}.jpg`, file, { contentType: "image/jpeg" })));
  const note = uploads.some((u) => u.error) ? " Some photos did not upload." : "";
  return { ok: (traderId ? done.ok : "Your job is posted. Matching traders can now see it and contact you.") + note };
}

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  const sb = await db();
  if (!sb) return OFFLINE;
  const password = field(f, "password");
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const next = safeNext(field(f, "next"));
  const { data, error } = await sb.auth.signUp({
    email: field(f, "email"), password,
    options: { data: { full_name: field(f, "full_name") }, emailRedirectTo: `${AUTH_ORIGIN}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message };
  if (data.session) redirect(next);
  return { ok: "Check your email and follow the link to confirm your account." };
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const sb = await db();
  if (!sb) return OFFLINE;
  const { error } = await sb.auth.signInWithPassword({ email: field(f, "email"), password: field(f, "password") });
  if (error) return { error: "Email or password not recognised, or the email is not yet confirmed." };
  redirect(safeNext(field(f, "next")));
}

export async function signOut() {
  const sb = await db();
  await sb?.auth.signOut();
  redirect("/");
}

export async function forgotPassword(_: FormState, f: FormData): Promise<FormState> {
  const sb = await db();
  if (!sb) return OFFLINE;
  await sb.auth.resetPasswordForEmail(field(f, "email"), { redirectTo: `${AUTH_ORIGIN}/auth/confirm?next=/reset-password` });
  return { ok: "If that email has an account, a reset link is on its way." };
}

export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  const { sb } = await requireUser("/reset-password");
  const password = field(f, "password");
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const { error } = await sb.auth.updateUser({ password });
  return error ? { error: error.message } : { ok: "Password updated." };
}

export async function saveTrader(_: FormState, f: FormData): Promise<FormState> {
  const { sb, user } = await requireUser("/dashboard");
  const trades = f.getAll("trades").map(String).filter((s) => optionBySlug(s));
  const coverage = parseCoverage(field(f, "coverage"));
  const website = field(f, "website");
  if (trades.length < 1 || trades.length > 40) return { error: "Choose between 1 and 40 trades and services." };
  if (!coverage.length) return { error: "Add at least one postcode district (SW18) or area (SW)." };
  if (website && !/^https?:\/\//i.test(website)) return { error: "Website must start with https://" };
  const row = {
    business_name: field(f, "business_name"), trade_slugs: trades, description: field(f, "description"),
    phone: field(f, "phone"), email: field(f, "email"), website: website || null, town: field(f, "town"), coverage, alerts: f.has("alerts"),
  };
  const { data: existing } = await sb.from("traders").select("id").eq("owner_id", user.id).maybeSingle();
  const { error } = existing
    ? await sb.from("traders").update(row).eq("id", existing.id)
    : await sb.from("traders").insert({ ...row, owner_id: user.id, slug: `${slugify(row.business_name) || "trader"}-${crypto.randomUUID().slice(0, 6)}` });
  if (error) return { error: "Could not save. Check each field and try again." };
  revalidatePath("/dashboard", "layout");
  if (!existing) redirect("/dashboard");
  return { ok: "Profile saved." };
}

export async function addPhotos(_: FormState, f: FormData): Promise<FormState> {
  const { sb, user } = await requireUser("/dashboard");
  const { data: t } = await sb.from("traders").select("id, slug").eq("owner_id", user.id).maybeSingle();
  if (!t) return { error: "Create your profile first." };
  const files = photoFiles(f, GALLERY_MAX);
  if (!files.length) return { error: "Choose at least one photo." };
  let failed = 0;
  // One at a time, so the limit on the number of photos holds.
  for (const file of files) {
    const { error } = await sb.storage.from(GALLERY).upload(`${t.id}/${crypto.randomUUID()}.jpg`, file, { contentType: "image/jpeg" });
    if (error) failed++;
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/traders/${t.slug}`);
  if (failed) return { error: `${failed} photo(s) did not upload. You can show up to ${GALLERY_MAX}.` };
  return { ok: "Photos added." };
}

export async function removePhoto(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  await sb.storage.from(GALLERY).remove([field(f, "path")]); // storage rules allow only the owner or an admin
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin");
}

export async function submitReview(_: FormState, f: FormData): Promise<FormState> {
  const { sb, user } = await requireUser("/account");
  const rating = Number(field(f, "rating"));
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose a rating." };
  if (field(f, "genuine") !== "on") return { error: "Please confirm this is your own experience." };
  const { error } = await sb.from("reviews").insert({
    trader_id: field(f, "trader_id"), author_id: user.id, author_name: field(f, "author_name"), rating, body: field(f, "body"),
  });
  if (error) return { error: error.code === "23505" ? "You have already reviewed this business." : "That review could not be saved." };
  return { ok: "Thank you. Your review will appear once it has been checked." };
}

export async function replyToReview(f: FormData) {
  const { sb } = await requireUser("/dashboard");
  await sb.rpc("reply_to_review", { review_id: field(f, "id"), reply: field(f, "reply").slice(0, 1000) });
  revalidatePath("/dashboard", "layout");
}

export async function closeLead(f: FormData) {
  const { sb } = await requireUser("/account");
  await sb.from("leads").update({ status: "closed" }).eq("id", field(f, "id"));
  revalidatePath("/account");
}

export async function moderateTrader(f: FormData) {
  const { sb } = await requireAdmin();
  await sb.from("traders").update({
    status: field(f, "status"), checked_id: f.has("checked_id"),
    checked_insurance: f.has("checked_insurance"), checked_address: f.has("checked_address"),
  }).eq("id", field(f, "id"));
  revalidatePath("/admin");
}

export async function moderateReview(f: FormData) {
  const { sb } = await requireAdmin();
  await sb.from("reviews").update({ status: field(f, "status") }).eq("id", field(f, "id"));
  revalidatePath("/admin");
}
