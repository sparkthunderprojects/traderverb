import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Area, Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { PrintButton } from "@/components/PrintButton";
import { signOff } from "@/lib/actions-polish";
import { db } from "@/lib/supabase";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Job sign-off", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Form = { work: string; created_at: string; signed_at: string | null; signed_name: string | null; comment: string; by_account: boolean; title: string; business_name: string; needs_login: boolean; own: boolean };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sb = /^[0-9a-f-]{36}$/.test(token) ? await db() : null;
  const s = sb ? ((await sb.rpc("get_signoff", { p_token: token })).data as Form | null) : null;
  if (!s) notFound();
  return (
    <div className="wrap max-w-2xl space-y-4 py-8">
      <h1 className="text-3xl">Job sign-off</h1>
      <p className="font-semibold">{s.business_name} · {s.title}</p>
      <p className="text-sm text-slate-500">Prepared {fmtDate(s.created_at)}</p>
      <p className="card whitespace-pre-line">{s.work}</p>
      {s.signed_at ? (
        <div className="card">
          <p className="font-semibold">Signed by {s.signed_name} on {fmtDate(s.signed_at)}</p>
          <p className="text-sm">{s.by_account ? "Signed from the customer’s account." : "Signed through the shared link."}</p>
          {s.comment && <p className="mt-2 whitespace-pre-line">{s.comment}</p>}
        </div>
      ) : s.own ? (
        <p className="card">Send this page’s link to your customer to sign.</p>
      ) : s.needs_login ? (
        <p className="card"><Link href={`/login?next=/s/${token}`} className="underline">Log in</Link> to the account that posted this job to sign it.</p>
      ) : (
        <div className="card print:hidden">
          <ActionForm action={signOff} submit="Sign off this job" keep>
            <input type="hidden" name="token" value={token} />
            <Field label="Your full name" name="name" required minLength={2} maxLength={100} />
            <Area label="Comments or anything still to do (optional)" name="comment" maxLength={1000} rows={3} />
            <label className="flex gap-3 text-sm"><input type="checkbox" name="agree" required className="mt-1" /><span>I confirm the work described above has been done. This does not remove my legal rights.</span></label>
          </ActionForm>
        </div>
      )}
      <PrintButton />
    </div>
  );
}
