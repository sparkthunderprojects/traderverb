import type { Metadata } from "next";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { cancelInvite, inviteStaff, leaveTeam, removeStaff } from "@/lib/actions-team";
import { myListing } from "@/lib/me";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Your team", robots: { index: false } };

type Row = { kind: "member" | "invite"; id: string; email: string; created_at: string; expires_at: string | null };

export default async function Page() {
  const { sb, t, owner } = await myListing("/dashboard/team");
  if (!owner) {
    return (
      <>
        <h1 className="text-3xl">Your team</h1>
        <div className="card space-y-3">
          <p>You work on the {t.business_name} account. The owner manages the team, the business profile and the plan.</p>
          <form action={leaveTeam}><button className="btn-alt">Leave this team</button></form>
        </div>
      </>
    );
  }
  const { data } = await sb.rpc("team_list");
  const rows = (data ?? []) as Row[];
  const staff = rows.filter((r) => r.kind === "member");
  const invites = rows.filter((r) => r.kind === "invite");
  return (
    <>
      <h1 className="text-3xl">Your team</h1>
      <p>Add colleagues so they can work on {t.business_name}&apos;s jobs, messages, quotes and documents from their own login. Only you can change the business profile, the plan and the team. Up to 10 people.</p>
      <section className="card">
        <h2 className="mb-3 text-xl">Invite a colleague</h2>
        <ActionForm action={inviteStaff} submit="Send invitation">
          <Field label="Their email address" name="email" type="email" required maxLength={254} />
        </ActionForm>
        <p className="mt-3 text-sm">They sign in, or create an account, with that same email address. Someone who already runs their own Traderverb business cannot join a team.</p>
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl">On the team ({staff.length})</h2>
        {staff.length === 0 && <p>No one yet.</p>}
        {staff.map((m) => (
          <form key={m.id} action={removeStaff} className="flex flex-wrap items-center justify-between gap-2">
            <span>{m.email} <span className="text-sm">since {fmtDate(m.created_at)}</span></span>
            <input type="hidden" name="id" value={m.id} />
            <button className="btn-alt !px-4 !py-2 text-sm">Remove</button>
          </form>
        ))}
      </section>
      {invites.length > 0 && (
        <section className="card space-y-3">
          <h2 className="text-xl">Waiting to join ({invites.length})</h2>
          {invites.map((i) => (
            <form key={i.id} action={cancelInvite} className="flex flex-wrap items-center justify-between gap-2">
              <span>{i.email} <span className="text-sm">{i.expires_at && new Date(i.expires_at) < new Date() ? "expired" : `until ${fmtDate(i.expires_at!)}`}</span></span>
              <input type="hidden" name="id" value={i.id} />
              <button className="btn-alt !px-4 !py-2 text-sm">Cancel</button>
            </form>
          ))}
        </section>
      )}
    </>
  );
}
