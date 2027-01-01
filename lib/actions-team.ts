"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/Forms";
import { requireUser } from "./supabase";
import { field } from "./util";

const UUID = /^[0-9a-f-]{36}$/;
const msg = (e: { message?: string } | null, fallback: string) => (e?.message && !/^(permission|new row|duplicate|null value)/i.test(e.message) && e.message.length < 140 ? e.message : fallback);

/** The owner invites a colleague by email. The invitation email is sent by the database. */
export async function inviteStaff(_: FormState, f: FormData): Promise<FormState> {
  const { sb } = await requireUser("/dashboard/team");
  const email = field(f, "email").toLowerCase();
  const { error } = await sb.rpc("team_invite", { p_email: email });
  if (error) return { error: msg(error, "Could not send the invitation. Try again.") };
  revalidatePath("/dashboard/team");
  return { ok: `Invitation sent to ${email}. The link works for 7 days.` };
}

export async function cancelInvite(f: FormData) {
  const { sb } = await requireUser("/dashboard/team");
  const id = field(f, "id");
  if (UUID.test(id)) await sb.rpc("team_cancel_invite", { p_invite: id });
  revalidatePath("/dashboard/team");
}

export async function removeStaff(f: FormData) {
  const { sb } = await requireUser("/dashboard/team");
  const id = field(f, "id");
  if (UUID.test(id)) await sb.rpc("team_remove", { p_user: id });
  revalidatePath("/dashboard/team");
}

export async function leaveTeam() {
  const { sb } = await requireUser("/dashboard/team");
  await sb.rpc("team_leave");
  redirect("/dashboard/profile");
}

export async function acceptInvite(f: FormData) {
  const token = field(f, "token");
  if (!UUID.test(token)) redirect("/dashboard");
  const { sb } = await requireUser(`/team/join?token=${token}`);
  const { error } = await sb.rpc("team_accept", { p_token: token });
  if (error) redirect(`/team/join?token=${token}&err=${encodeURIComponent(msg(error, "Could not join the team."))}`);
  redirect("/dashboard");
}
