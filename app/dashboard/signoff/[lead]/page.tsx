import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Area } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { saveSignoff } from "@/lib/actions-polish";
import { myListing } from "@/lib/me";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Job sign-off", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lead: string }> }) {
  const { lead } = await params;
  if (!/^[0-9a-f-]{36}$/.test(lead)) notFound();
  const { sb, t } = await myListing(`/dashboard/signoff/${lead}`);
  const [{ data: job }, { data: s }] = await Promise.all([
    sb.from("leads").select("title").eq("id", lead).maybeSingle(),
    sb.from("signoffs").select("*").eq("lead_id", lead).eq("trader_id", t.id).maybeSingle(),
  ]);
  if (!job) notFound();
  return (
    <>
      <Link href="/dashboard" className="text-sm underline">Back to jobs</Link>
      <h1 className="text-3xl">Sign-off: {job.title}</h1>
      {!s?.signed_at && (
        <div className="card">
          <ActionForm action={saveSignoff} submit="Save form" keep>
            <input type="hidden" name="lead" value={lead} />
            <Area label="Work completed" name="work" defaultValue={s?.work} required minLength={10} maxLength={2000} rows={5} />
          </ActionForm>
        </div>
      )}
      {s && (
        <p className="card break-all text-sm">
          {s.signed_at ? `Signed by ${s.signed_name}. ` : "Waiting for the customer. Send them this link: "}
          <a className="underline" href={`/s/${s.token}`}>{`${SITE_URL}/s/${s.token}`}</a>
        </p>
      )}
    </>
  );
}
