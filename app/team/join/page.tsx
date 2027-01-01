import type { Metadata } from "next";
import Link from "next/link";
import { acceptInvite } from "@/lib/actions-team";
import { requireUser } from "@/lib/supabase";

export const metadata: Metadata = { title: "Join a team", robots: { index: false } };
const UUID = /^[0-9a-f-]{36}$/;

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; err?: string }> }) {
  const { token = "", err } = await searchParams;
  const valid = UUID.test(token);
  const { sb } = await requireUser(`/team/join?token=${encodeURIComponent(token)}`);
  const { data } = valid ? await sb.rpc("team_preview", { p_token: token }) : { data: null };
  const inv = (data as { business_name: string; invited_email: string; my_email: string }[] | null)?.[0];
  return (
    <div className="wrap max-w-lg space-y-4 py-10">
      <h1 className="text-3xl">Join a team</h1>
      {err && <p className="card border-red-300 bg-red-50" role="alert">{err}</p>}
      {!inv ? (
        <div className="card space-y-3">
          <p>This invitation has expired, was already used, or the link is not complete. Ask the account owner to send a new one.</p>
          <Link href="/dashboard" className="btn-alt w-fit">Go to your account</Link>
        </div>
      ) : (
        <div className="card space-y-3">
          <p><strong>{inv.business_name}</strong> has invited <strong>{inv.invited_email}</strong> to work on their Traderverb account: jobs, messages and quotes.</p>
          {inv.my_email !== inv.invited_email ? (
            <p>You are signed in as {inv.my_email}. Sign out and sign in with {inv.invited_email} to accept.</p>
          ) : (
            <form action={acceptInvite}><input type="hidden" name="token" value={token} /><button className="btn">Join {inv.business_name}</button></form>
          )}
        </div>
      )}
    </div>
  );
}
